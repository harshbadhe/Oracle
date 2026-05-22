# 🚀 Deploy PriceOracle Contract on Sepolia

## Step 1: Copy the Contract
Copy the contract from `PriceOracle.sol` file

## Step 2: Deploy in Remix
1. Go to https://remix.ethereum.org
2. Create new file: `PriceOracle.sol`
3. Paste the contract code
4. Go to "Solidity Compiler" tab
5. Select compiler version: `0.8.x`
6. Click "Compile PriceOracle.sol"

## Step 3: Deploy
1. Go to "Deploy & Run Transactions" tab
2. Select Environment: "Injected Provider - MetaMask"
3. Make sure MetaMask is on **Sepolia Testnet**
4. In constructor, paste one of these Chainlink Price Feed addresses:

### 📊 Sepolia Price Feeds:
- **ETH/USD**: `0x694AA1769357215DE4FAC081bf1f309aDC325306`
- **BTC/USD**: `0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43`
- **LINK/USD**: `0xc59E3633BAAC79493d908e63626716e204A45EdF`

5. Click "Deploy"
6. Confirm transaction in MetaMask
7. **Copy your deployed contract address**

## Step 4: Update Frontend
After deployment, update `src/config.js`:

```javascript
export const PRICE_CONTRACT_ADDRESS = "YOUR_DEPLOYED_CONTRACT_ADDRESS_HERE";
```

## Step 5: Test
1. Call `checkPriceMovement()` function in Remix or your app
2. Watch events appear in your React app!

## 💡 Tips:
- Get Sepolia ETH from: https://sepoliafaucet.com
- ETH/USD updates frequently (good for testing)
- BTC/USD is more stable but still updates regularly
- Each `checkPriceMovement()` call costs gas!

## 🎯 Price Alert Feature:
- Enter full price values (e.g., 3500 for ETH or 95000 for BTC)
- Get notified when price reaches your target
- Works automatically with live event listeners
