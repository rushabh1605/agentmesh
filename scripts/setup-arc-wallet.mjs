import { ethers } from "ethers";

const wallet = ethers.Wallet.createRandom();
console.log("=== SAVE THESE VALUES ===");
console.log("Address:    ", wallet.address);
console.log("Private key:", wallet.privateKey);
console.log("=========================");