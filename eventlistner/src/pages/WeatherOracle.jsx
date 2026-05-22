import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { WEATHER_CONTRACT_ADDRESS, WEATHER_ABI } from '../config';

function WeatherOracle() {
  const [account, setAccount] = useState('');
  const [contract, setContract] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentTemp, setCurrentTemp] = useState(null);
  const [currentHumidity, setCurrentHumidity] = useState(null);
  const [city, setCity] = useState('');

  const API_KEY = "ed8b32d11b54a1194a7caeaadf41c1a7"; // Provided by user

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contractInstance = new ethers.Contract(WEATHER_CONTRACT_ADDRESS, WEATHER_ABI, signer);
        setContract(contractInstance);
      } catch (err) {
        console.error("Wallet connection failed:", err);
      }
    } else {
      alert('Please install MetaMask to use this dApp!');
    }
  };

  const fetchBlockchainStateAndLogs = async () => {
    if (contract) {
      try {
        // Fetch current on-chain state
        const state = await contract.getWeather();
        setCurrentTemp(Number(state[0]));
        setCurrentHumidity(Number(state[1]));

        // Fetch past events
        const provider = contract.runner?.provider;
        if (!provider) return;

        const currentBlock = await provider.getBlockNumber();
        const startBlock = currentBlock - 5000;

        const updateFilter = contract.filters.WeatherUpdated();
        const updateLogs = await contract.queryFilter(updateFilter, startBlock, "latest");

        const allLogs = updateLogs.map(log => ({
          txHash: log.transactionHash,
          blockNumber: log.blockNumber,
          temp: Number(log.args[0]),
          hum: Number(log.args[1])
        }));

        allLogs.sort((a, b) => b.blockNumber - a.blockNumber);
        setEvents(allLogs);

      } catch (err) {
        console.error("Failed to fetch weather logs:", err);
      }
    }
  };

  useEffect(() => {
    fetchBlockchainStateAndLogs();

    // Setup Live Event Listeners
    if (contract) {
      const handleUpdate = (temp, hum, eventLog) => {
        setEvents(current => [{
          txHash: eventLog.log.transactionHash,
          blockNumber: eventLog.log.blockNumber,
          temp: Number(temp),
          hum: Number(hum)
        }, ...current]);
        setCurrentTemp(Number(temp));
        setCurrentHumidity(Number(hum));
      };

      contract.on("WeatherUpdated", handleUpdate);

      return () => {
        contract.off("WeatherUpdated", handleUpdate);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contract]);

  const handleUpdateWeather = async (e) => {
    e.preventDefault();
    if (!contract) return alert("Please connect wallet first!");
    if (!city || city.trim() === '') return alert("Please enter a city name.");
    if (WEATHER_CONTRACT_ADDRESS === "0xYOUR_WEATHER_ADDRESS_HERE") return alert("Please add the Weather Contract Address to your config.js first!");

    setLoading(true);
    try {
      // 1. Fetch real-world data from OpenWeatherAPI
      const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`);
      const data = await response.json();

      if (data.cod !== 200) {
        throw new Error(data.message || "Failed to fetch weather data.");
      }

      const tempInt = Math.round(data.main.temp);
      const humInt = Math.round(data.main.humidity);

      console.log(`Sending to Blockchain -> Temp: ${tempInt}°C, Humidity: ${humInt}%`);

      // 2. Push real-world data to the Smart Contract
      const tx = await contract.updateWeather(tempInt, humInt);
      await tx.wait(); // Will trigger live event listeners upon success

      setCity(''); // Clear input

    } catch (err) {
      console.error(err);
      if (err.reason) {
        alert(`Contract Error: ${err.reason}`);
      } else {
        alert(`Error pushing weather: ${err.message}`);
      }
    }
    setLoading(false);
  };

  const formatAddress = (addr) => `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-900 to-blue-900 text-slate-100 font-sans">
      <nav className="bg-cyan-900/80 backdrop-blur-md sticky top-0 z-50 shadow-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <a href="/" className="text-cyan-400 hover:text-cyan-200 transition-colors p-2 bg-white/5 hover:bg-white/10 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </a>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-cyan-500 text-white flex justify-center items-center rounded-xl shadow-lg shadow-cyan-500/30">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-300">
                Weather Node
              </h1>
            </div>
          </div>
          <div>
            {account ? (
              <div className="bg-cyan-800 border border-cyan-700 text-cyan-200 py-2 px-4 rounded-full font-medium shadow-sm flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-pulse"></div>
                {formatAddress(account)}
              </div>
            ) : (
              <button
                onClick={connectWallet}
                className="bg-cyan-600 hover:bg-cyan-500 text-white py-2.5 px-6 rounded-full font-semibold transition-all shadow-lg shadow-cyan-600/30"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Decentralized <span className="text-cyan-400">Weather</span> Node
          </h2>
          <p className="text-lg text-cyan-100/70">
            Fetch real-world weather data from OpenWeather and push it natively into an Ethereum Smart Contract for Oracle processing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/10 relative overflow-hidden">
              <h3 className="text-xl font-bold mb-6 text-slate-200">On-Chain Weather</h3>

              <div className="flex flex-col gap-6 mb-8">
                <div className="flex justify-between items-center bg-cyan-950/40 p-4 rounded-2xl border border-white/5">
                  <div className="text-cyan-400 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    Temperature
                  </div>
                  <div className="text-3xl font-bold text-white">
                    {currentTemp !== null ? `${currentTemp}°C` : '--'}
                  </div>
                </div>

                <div className="flex justify-between items-center bg-cyan-950/40 p-4 rounded-2xl border border-white/5">
                  <div className="text-cyan-400 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                    Humidity
                  </div>
                  <div className="text-3xl font-bold text-white">
                    {currentHumidity !== null ? `${currentHumidity}%` : '--'}
                  </div>
                </div>
              </div>

              <form onSubmit={handleUpdateWeather} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Location Query</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter city (e.g. London)"
                    className="w-full px-4 py-3 rounded-xl border border-white/20 bg-slate-900/50 focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all text-white placeholder-slate-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !account}
                  className={`w-full py-4 rounded-xl font-bold text-white transition-all ${loading || !account
                    ? 'bg-slate-700 cursor-not-allowed text-slate-400'
                    : 'bg-cyan-600 hover:bg-cyan-500 shadow-lg shadow-cyan-500/25'
                    }`}
                >
                  {loading ? 'Executing Oracle Task...' : !account ? 'Connect to Trigger' : 'Fetch & Push On-Chain'}
                </button>
              </form>
            </div>

            {WEATHER_CONTRACT_ADDRESS === "0xYOUR_WEATHER_ADDRESS_HERE" && (
              <div className="bg-rose-500/20 text-rose-200 border border-rose-500/30 rounded-2xl p-4">
                <strong>Hold Up!</strong> You haven't added your Contract Address to <code>config.js</code>. The DApp will not work until you deploy the contract and paste the address!
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/10 min-h-[500px]">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Oracle Injection Logs
                </h3>
                <div className="text-sm font-medium text-cyan-400 bg-cyan-400/10 px-3 py-1 rounded-full">
                  {events.length} Updates Found
                </div>
              </div>

              {!account ? (
                <div className="flex flex-col items-center justify-center h-[350px] text-slate-500 text-center">
                  <p className="text-lg font-medium text-slate-400">Connect wallet to view events</p>
                </div>
              ) : events.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[350px] text-slate-500 text-center">
                  <p className="text-lg font-medium text-slate-400">No oracle updates logged yet.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[550px] overflow-y-auto pr-2 custom-scrollbar">
                  {events.map((evt, idx) => {
                    return (
                      <div
                        key={evt.txHash + idx}
                        className="p-5 rounded-2xl border border-white/5 bg-slate-900/50"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-cyan-500/20 text-cyan-400">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div>
                              <h4 className="font-bold text-lg text-white">Weather Updated</h4>
                              <p className="text-xs text-slate-400 font-medium">Block: {evt.blockNumber}</p>
                            </div>
                          </div>

                          <a target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${evt.txHash}`} className="px-3 py-1 text-xs font-bold rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10">
                            {formatAddress(evt.txHash)} ↗
                          </a>
                        </div>

                        <div className="flex gap-8 bg-slate-950/50 p-4 rounded-xl border border-white/5">
                          <div>
                            <div className="text-xs text-slate-500 mb-1">Temperature</div>
                            <div className="text-xl font-bold text-white">{evt.temp}°C</div>
                          </div>
                          <div>
                            <div className="text-xs text-slate-500 mb-1">Humidity</div>
                            <div className="text-xl font-bold text-white">{evt.hum}%</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
      <style dangerouslySetInnerHTML={{
        __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #334155; border-radius: 20px; }
      `}} />
    </div>
  );
}

export default WeatherOracle;
