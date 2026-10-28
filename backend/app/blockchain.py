# backend/app/blockchain.py

import json
from web3 import Web3
import os
from dotenv import load_dotenv

# --- Load Environment Variables ---
# This line looks for a .env file in the parent directory (which is 'backend')
# and loads the variables from it into the environment.
dotenv_path = os.path.join(os.path.dirname(__file__), '..', '.env')
load_dotenv(dotenv_path=dotenv_path)


# --- 1. Configuration ---
GANACHE_URL = os.getenv("GANACHE_URL", "http://127.0.0.1:7545")

# Shared secret that log-writing clients send in the X-API-Key header
API_KEY = os.getenv("LOG_API_KEY")
if not API_KEY:
    raise ValueError("LOG_API_KEY must be set in backend/.env.")

# --- Securely load the private key from the environment ---
# os.getenv() reads the variable we defined in our .env file.
ACCOUNT_PRIVATE_KEY = os.getenv("GANACHE_PRIVATE_KEY")

# A crucial safety check. If the key is missing, the app will refuse to start.
if not ACCOUNT_PRIVATE_KEY:
    raise ValueError("A GANACHE_PRIVATE_KEY must be set in the .env file.")


# --- 2. Web3 Connection ---
w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
try:
    account = w3.eth.account.from_key(ACCOUNT_PRIVATE_KEY)
    w3.eth.default_account = account.address
except Exception as e:
    # This provides a helpful error message if the key format is wrong.
    raise ValueError(f"Invalid private key format in .env file: {e}")


# --- 3. Load Contract Artifacts ---
def load_contract_artifacts():
    """Loads contract ABI and bytecode from the 'contracts' folder."""
    base_path = os.getcwd()
    abi_path = os.path.join(base_path, 'contracts', 'abi.json')
    bytecode_path = os.path.join(base_path, 'contracts', 'bytecode.json')
    with open(abi_path, 'r') as f:
        abi = json.load(f)
    with open(bytecode_path, 'r') as f:
        bytecode_data = json.load(f)
        bytecode = bytecode_data['object']
    return abi, bytecode

abi, bytecode = load_contract_artifacts()
Contract = w3.eth.contract(abi=abi, bytecode=bytecode)


# --- 4. Contract Deployment and Interaction Logic ---
CONTRACT_ADDRESS_FILE = os.path.join(os.getcwd(), 'contract_address.txt')

def deploy_contract():
    """Deploys the contract and saves its address."""
    print("Deploying contract...")
    tx_hash = Contract.constructor().transact()
    tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    contract_address = tx_receipt.contractAddress
    with open(CONTRACT_ADDRESS_FILE, 'w') as f:
        f.write(contract_address)
    print(f"Contract deployed at: {contract_address}")
    return contract_address

def get_contract_instance():
    """Gets an instance of the deployed contract or deploys a new one."""
    try:
        with open(CONTRACT_ADDRESS_FILE, 'r') as f:
            contract_address = f.read().strip()
        if not contract_address:
            raise FileNotFoundError
        print(f"Found existing contract at: {contract_address}")
    except FileNotFoundError:
        contract_address = deploy_contract()
    return w3.eth.contract(address=contract_address, abi=abi)


# --- 5. Initialize and Export the Contract ---
# This runs once when the server starts.
contract_instance = get_contract_instance()