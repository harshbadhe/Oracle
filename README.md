# Web3 Oracle Dashboard

A decentralized application (dApp) frontend built with React and Vite. This project interacts with various smart contracts to provide real-time data feeds and manage decentralized services. 

## 🌟 Core Features

### 💰 Price Oracle
The **Price Feed** module interfaces with the on-chain `PriceOracle` smart contract (`PriceOracle.sol`). It fetches, listens to, and displays real-time asset price data securely verified on the blockchain.

### 🌤️ Weather Oracle
The **Weather Oracle** module reads and listens to weather data that has been reported on-chain. It serves as a decentralized weather dashboard, which can be useful for decentralized insurance or agricultural smart contracts that rely on verified weather events.

### ➕ Additional Modules
- **Medical Appointments:** Decentralized booking and management of medical appointments via smart contracts.
- **Pet Adoption:** A decentralized directory and adoption tracking system for pets.

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+ recommended)
- Git
- Web3 Wallet extension (e.g., MetaMask)

### Installation

1. Navigate to the project directory:
   ```bash
   cd eventlistner
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

### Configuration
Make sure your smart contract ABIs and network addresses are properly configured. You can update your contract details inside `src/config.js`. *(Note: This file is ignored by Git to keep deployment configurations safe!)*

### Running Locally
To start the Vite development server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) to view it in your browser.

## 🛠️ Technologies Used
- **Frontend:** React, Vite
- **Web3:** ethers.js / web3.js (Contract interactions & Event listening)
- **Smart Contracts:** Solidity
