export const CONTRACT_ADDRESS = "0xD97219a2FB7E29eaA472c7F8553fc3C4290bA9DD";
export const ABI = [
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "uint256", "name": "appointmentId", "type": "uint256" },
      { "indexed": true, "internalType": "address", "name": "patient", "type": "address" },
      { "indexed": false, "internalType": "string", "name": "doctorName", "type": "string" },
      { "indexed": false, "internalType": "uint256", "name": "timeSlot", "type": "uint256" }
    ],
    "name": "AppointmentBooked",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "uint256", "name": "appointmentId", "type": "uint256" },
      { "indexed": true, "internalType": "address", "name": "patient", "type": "address" }
    ],
    "name": "AppointmentCancelled",
    "type": "event"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "_doctorName", "type": "string" },
      { "internalType": "uint256", "name": "_timeSlot", "type": "uint256" }
    ],
    "name": "bookAppointment",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "uint256", "name": "_appointmentId", "type": "uint256" }
    ],
    "name": "cancelAppointment",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "appointmentCounter",
    "outputs": [
      { "internalType": "uint256", "name": "", "type": "uint256" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "uint256", "name": "", "type": "uint256" }
    ],
    "name": "appointments",
    "outputs": [
      { "internalType": "uint256", "name": "appointmentId", "type": "uint256" },
      { "internalType": "address", "name": "patient", "type": "address" },
      { "internalType": "string", "name": "doctorName", "type": "string" },
      { "internalType": "uint256", "name": "timeSlot", "type": "uint256" },
      { "internalType": "enum AppointmentBooking.Status", "name": "status", "type": "uint8" }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

export const PRICE_CONTRACT_ADDRESS = "0x7E72d2347cB62F1854dB5AD0De377Dc81c015198";
export const PRICE_ABI = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_priceFeed",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "int256",
        "name": "previousPrice",
        "type": "int256"
      },
      {
        "indexed": false,
        "internalType": "int256",
        "name": "currentPrice",
        "type": "int256"
      }
    ],
    "name": "PriceDecreased",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "int256",
        "name": "previousPrice",
        "type": "int256"
      },
      {
        "indexed": false,
        "internalType": "int256",
        "name": "currentPrice",
        "type": "int256"
      }
    ],
    "name": "PriceIncreased",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "checkPriceMovement",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getLatestPrice",
    "outputs": [
      {
        "internalType": "int256",
        "name": "",
        "type": "int256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "lastPrice",
    "outputs": [
      {
        "internalType": "int256",
        "name": "",
        "type": "int256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

export const WEATHER_CONTRACT_ADDRESS = "0xd1865F9e18c6B7326bA9f0fAaff706BFa9F9f313"; // Replace when you have it
export const WEATHER_ABI = [
  {
    "inputs": [
      {
        "internalType": "int256",
        "name": "_temp",
        "type": "int256"
      },
      {
        "internalType": "uint256",
        "name": "_humidity",
        "type": "uint256"
      }
    ],
    "name": "updateWeather",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "int256",
        "name": "temp",
        "type": "int256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "hum",
        "type": "uint256"
      }
    ],
    "name": "WeatherUpdated",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "getWeather",
    "outputs": [
      {
        "internalType": "int256",
        "name": "",
        "type": "int256"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "humidity",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "temperature",
    "outputs": [
      {
        "internalType": "int256",
        "name": "",
        "type": "int256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
];

export const PET_CONTRACT_ADDRESS = "0xA2b516a343f7Db540827DA9F03283583968050AD";
export const PET_ABI = [
	{
		"inputs": [],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "id",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "address",
				"name": "user",
				"type": "address"
			}
		],
		"name": "AdoptionApproved",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "id",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "address",
				"name": "user",
				"type": "address"
			}
		],
		"name": "AdoptionRequested",
		"type": "event"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "id",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "name",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "breed",
				"type": "string"
			}
		],
		"name": "PetAdded",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "_name",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "_breed",
				"type": "string"
			}
		],
		"name": "addPet",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "_id",
				"type": "uint256"
			}
		],
		"name": "approveAdoption",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "_id",
				"type": "uint256"
			}
		],
		"name": "getPet",
		"outputs": [
			{
				"internalType": "string",
				"name": "",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "",
				"type": "string"
			},
			{
				"internalType": "bool",
				"name": "",
				"type": "bool"
			},
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "owner",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "petCount",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "pets",
		"outputs": [
			{
				"internalType": "string",
				"name": "name",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "breed",
				"type": "string"
			},
			{
				"internalType": "bool",
				"name": "adopted",
				"type": "bool"
			},
			{
				"internalType": "address",
				"name": "adopter",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "_id",
				"type": "uint256"
			}
		],
		"name": "requestAdoption",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	}
];