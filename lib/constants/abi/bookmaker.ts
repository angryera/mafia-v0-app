import { parseAbi, type Abi } from "viem";

const slipComponents = [
  { name: "bettor", type: "address" }, { name: "city", type: "uint8" }, { name: "currency", type: "uint8" },
  { name: "status", type: "uint8" }, { name: "pendingLegs", type: "uint8" }, { name: "placedAt", type: "uint48" },
  { name: "settledAt", type: "uint48" }, { name: "stake", type: "uint256" }, { name: "potentialPayout", type: "uint256" },
  { name: "paidOut", type: "uint256" }, { name: "legsHash", type: "bytes32" },
  { name: "legs", type: "tuple[]", components: [{ name: "eventId", type: "uint256" }, { name: "option", type: "uint8" }, { name: "odds", type: "uint32" }] },
] as const;

// These tuples mirror the Bookmaker.sol views returned through the proxy.
export const bookmakerAbi: Abi = [
  ...parseAbi([
  "function getBookies() view returns ((uint8 city,bool hasItem,uint256 itemId,address owner,(bool cashEnabled,bool mafiaEnabled,uint256 minCashBet,uint256 maxCashBet,uint256 minMafiaBet,uint256 maxMafiaBet,uint256[2] liquidity,uint256[2] openStake) settings,uint256 openEventCount,(uint32 completed,uint32 cancelled,uint32 stolen) ownerStats,(bytes4 bgColor,bytes4 elementColor,bytes4 detailColor,uint48 updatedAt,string name,string logoUrl,string backgroundUrl) branding)[] list)",
  "function bookieOwner(uint8 city) view returns (address)",
  "function ownerStats(address owner) view returns (uint32 completed,uint32 cancelled,uint32 stolen)",
  "function setBranding(uint8 city,string name,string logoUrl,string backgroundUrl,bytes4 bgColor,bytes4 elementColor,bytes4 detailColor)",
  "function getOpenEvents(uint8 city,uint256 start,uint256 length) view returns (uint256 total,(uint256 eventId,uint8 city,uint8 status,uint8 winningOption,uint48 closeTime,uint48 createdAt,uint48 resolvedAt,address creator,address resolver,string title,string description,string[] options,uint32[] odds,uint256 slipCount,uint256[] cashStakes,uint256[] mafiaStakes)[] list)",
  "function getBetEvents(uint256[] eventIds) view returns ((uint256 eventId,uint8 city,uint8 status,uint8 winningOption,uint48 closeTime,uint48 createdAt,uint48 resolvedAt,address creator,address resolver,string title,string description,string[] options,uint32[] odds,uint256 slipCount,uint256[] cashStakes,uint256[] mafiaStakes)[] list)",
  "function previewEvent(uint256 eventId) view returns ((int256[2][] completePnl,uint256[2][] completePayout,int256[2] stealPnl,int256[2] cancelPnl,uint256[2] cancelPayout) preview)",
  "function playerStatusChecker() view returns (address)",
  "function maxSlipsPerEvent() view returns (uint256)",
  "function updateSettings(uint8 city,bool cashEnabled,bool mafiaEnabled,uint256 minCashBet,uint256 maxCashBet,uint256 minMafiaBet,uint256 maxMafiaBet)",
  "function depositLiquidity(uint8 city,uint8 currency,uint256 amount)",
  "function withdrawLiquidity(uint8 city,uint8 currency,uint256 amount)",
  "function createEvent(uint8 city,string title,string description,string[] options,uint32[] odds,uint48 closeTime) returns (uint256 eventId)",
  "function completeEvent(uint256 eventId,uint8 winningOption)",
  "function cancelEvent(uint256 eventId)",
  "function stealEvent(uint256 eventId)",
  "function placeBet(uint8 city,uint256[] eventIds,uint8[] options,uint8 currency,uint256 amount) returns (uint256 slipId)",
  "event EventCreated(uint256 indexed eventId,uint8 indexed city,address creator,uint48 closeTime)",
  "event BetPlaced(uint256 indexed slipId,address indexed bettor,uint8 indexed city,uint8 currency,uint256 stake,uint256 fee,uint256 potentialPayout)",
  ]),
  {
    type: "function", name: "getUserSlips", stateMutability: "view",
    inputs: [{ name: "user", type: "address" }, { name: "start", type: "uint256" }, { name: "length", type: "uint256" }],
    outputs: [
      { name: "total", type: "uint256" },
      { name: "ids", type: "uint256[]" },
      { name: "list", type: "tuple[]", components: slipComponents },
    ],
  },
  {
    type: "function", name: "getEventSlips", stateMutability: "view",
    inputs: [{ name: "eventId", type: "uint256" }, { name: "start", type: "uint256" }, { name: "length", type: "uint256" }],
    outputs: [
      { name: "total", type: "uint256" },
      { name: "ids", type: "uint256[]" },
      { name: "list", type: "tuple[]", components: slipComponents },
    ],
  },
  {
    type: "function", name: "getSlips", stateMutability: "view",
    inputs: [{ name: "slipIds", type: "uint256[]" }],
    outputs: [{ name: "list", type: "tuple[]", components: slipComponents }],
  },
];
