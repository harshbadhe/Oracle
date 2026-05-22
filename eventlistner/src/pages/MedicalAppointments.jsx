import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, ABI } from '../config';

function MedicalAppointments() {
  const [account, setAccount] = useState('');
  const [contract, setContract] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [doctorName, setDoctorName] = useState('');
  const [timeSlotStr, setTimeSlotStr] = useState('');

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
        setContract(contractInstance);
      } catch (err) {
        console.error("Wallet connection failed:", err);
      }
    } else {
      alert('Please install MetaMask to use this dApp!');
    }
  };

  const fetchAppointments = async () => {
    if (contract) {
      try {
        const counter = await contract.appointmentCounter();
        let fetchedData = [];
        // Assuming IDs start from 1 based on typical counter implementation
        for (let i = 1; i <= counter; i++) {
          const appt = await contract.appointments(i);
          // appt format: [appointmentId, patient, doctorName, timeSlot, status]
          fetchedData.push({
            id: appt[0].toString(),
            patient: appt[1],
            doctorName: appt[2],
            timeSlot: Number(appt[3]),
            status: appt[4].toString() // Usually 0 = Booked, 1 = Cancelled
          });
        }
        setAppointments(fetchedData.reverse()); // Show newest first
      } catch (err) {
        console.error("Failed to fetch appointments:", err);
      }
    }
  };

  useEffect(() => {
    fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contract]);

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!contract) return alert("Please connect wallet first!");
    if (!doctorName || !timeSlotStr) return alert("Please fill in all fields");

    setLoading(true);
    try {
      const timeStamp = Math.floor(new Date(timeSlotStr).getTime() / 1000);
      const tx = await contract.bookAppointment(doctorName, timeStamp);
      await tx.wait();
      
      setDoctorName('');
      setTimeSlotStr('');
      fetchAppointments();
    } catch (err) {
      console.error("Booking error:", err);
      alert("Error booking appointment. Check console.");
    }
    setLoading(false);
  };

  const handleCancelAppointment = async (id) => {
    if (!contract) return;
    setLoading(true);
    try {
      const tx = await contract.cancelAppointment(id);
      await tx.wait();
      fetchAppointments();
    } catch (err) {
      console.error("Cancellation error:", err);
      alert("Error cancelling appointment. Make sure you own this appointment.");
    }
    setLoading(false);
  };

  const formatAddress = (addr) => `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 text-slate-800 font-sans">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 shadow-sm border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <a href="/" className="text-slate-500 hover:text-blue-600 transition-colors p-2 bg-slate-100 hover:bg-blue-100 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </a>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-600 text-white flex justify-center items-center rounded-xl shadow-lg shadow-blue-200">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-700">
                MediBlock
              </h1>
            </div>
          </div>
          <div>
            {account ? (
              <div className="bg-blue-50 border border-blue-200 text-blue-800 py-2 px-4 rounded-full font-medium shadow-sm transition-all hover:shadow-md flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></div>
                {formatAddress(account)}
              </div>
            ) : (
              <button 
                onClick={connectWallet}
                className="bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-6 rounded-full font-semibold transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-blue-300"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Header Hero Section */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">
            Decentralized <span className="text-blue-600">Medical Appointments</span>
          </h2>
          <p className="text-lg text-slate-600">
            Securely book, manage, and verify your medical consultations on the blockchain. Transparent, immutable, and hassle-free.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Booking Form */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-indigo-500"></div>
              <h3 className="text-2xl font-bold mb-6 text-slate-800 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Book Appointment
              </h3>
              
              <form onSubmit={handleBookAppointment} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Doctor's Name</label>
                  <input 
                    type="text" 
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="e.g. Dr. Sarah Connor"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-700"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Date & Time</label>
                  <input 
                    type="datetime-local" 
                    value={timeSlotStr}
                    onChange={(e) => setTimeSlotStr(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-700"
                    required
                  />
                </div>
                
                <button 
                  type="submit" 
                  disabled={loading || !account}
                  className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all ${
                    loading || !account 
                      ? 'bg-slate-400 cursor-not-allowed shadow-none' 
                      : 'bg-blue-600 hover:bg-blue-700 hover:shadow-blue-300 transform hover:-translate-y-0.5 active:translate-y-0'
                  }`}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : !account ? (
                    'Connect Wallet to Book'
                  ) : (
                    'Confirm Appointment'
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Appointments List */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-100 min-h-[500px]">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  Appointments List
                </h3>
                <button onClick={fetchAppointments} className="text-slate-400 hover:text-blue-600 transition-colors p-2 bg-slate-50 rounded-full hover:bg-blue-50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>

              {!account ? (
                <div className="flex flex-col items-center justify-center h-[350px] text-slate-400 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <p className="text-lg font-medium">Connect your wallet</p>
                  <p className="text-sm">to view your medical appointments</p>
                </div>
              ) : appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[350px] text-slate-400 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p className="text-lg font-medium">No appointments found</p>
                  <p className="text-sm">Book one using the form</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                  {appointments.map((appt) => {
                    const dateObj = new Date(appt.timeSlot * 1000);
                    const isCancelled = appt.status === '1';
                    const isMyOwn = appt.patient.toLowerCase() === account?.toLowerCase();

                    return (
                      <div 
                        key={appt.id} 
                        className={`p-5 rounded-2xl border transition-all ${
                          isCancelled 
                          ? 'border-slate-100 bg-slate-50 opacity-75' 
                          : 'border-blue-100 hover:border-blue-300 hover:shadow-md bg-white'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isCancelled ? 'bg-slate-200 text-slate-500' : 'bg-blue-100 text-blue-600'
                            }`}>
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div>
                              <h4 className={`font-bold text-lg ${isCancelled ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                                {appt.doctorName}
                              </h4>
                              <p className="text-xs text-slate-500 font-medium">
                                Patient: {formatAddress(appt.patient)} {isMyOwn && <span className="text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full ml-1">(You)</span>}
                              </p>
                            </div>
                          </div>
                          
                          <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                            isCancelled 
                            ? 'bg-rose-100 text-rose-600' 
                            : 'bg-emerald-100 text-emerald-600'
                          }`}>
                            {isCancelled ? 'Cancelled' : 'Booked'}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between border-t border-slate-100 mt-4 pt-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {dateObj.toLocaleString(undefined, {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                          
                          {isMyOwn && !isCancelled && (
                            <button 
                              onClick={() => handleCancelAppointment(appt.id)}
                              disabled={loading}
                              className="text-sm font-medium text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors border border-transparent hover:border-rose-200"
                            >
                              Cancel
                            </button>
                          )}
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
      
      {/* Scrollbar Customization - We insert a small style block directly */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #cbd5e1;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
}

export default MedicalAppointments;
