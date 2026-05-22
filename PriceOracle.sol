// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

contract PriceOracle {
    AggregatorV3Interface internal priceFeed;
    int256 public lastPrice;

    event PriceIncreased(int256 previousPrice, int256 currentPrice);
    event PriceDecreased(int256 previousPrice, int256 currentPrice);

    // Sepolia ETH/USD Price Feed: 0x694AA1769357215DE4FAC081bf1f309aDC325306
    // Sepolia BTC/USD Price Feed: 0x1b44F3514812d835EB1BDB0acB33d3fA3351Ee43
    constructor(address _priceFeed) {
        priceFeed = AggregatorV3Interface(_priceFeed);
        lastPrice = getLatestPrice();
    }

    function getLatestPrice() public view returns (int256) {
        (, int256 price, , , ) = priceFeed.latestRoundData();
        return price;
    }

    function checkPriceMovement() public {
        int256 currentPrice = getLatestPrice();
        
        if (currentPrice > lastPrice) {
            emit PriceIncreased(lastPrice, currentPrice);
        } else if (currentPrice < lastPrice) {
            emit PriceDecreased(lastPrice, currentPrice);
        }
        
        lastPrice = currentPrice;
    }
}
