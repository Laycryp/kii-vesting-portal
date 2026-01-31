# Kii Vesting Portal 🛡️

**Professional Token Vesting Infrastructure for the KiiChain Ecosystem.**

![License](https://img.shields.io/badge/license-MIT-green)
![Network](https://img.shields.io/badge/network-KiiChain_Oro_Testnet-yellow)
![Status](https://img.shields.io/badge/status-Live_Beta-success)

## 🌐 Live Demo
**Try the DApp here:** [https://kii-vesting-portal.vercel.app/]

---

## 📖 Overview
**Kii Vesting Portal** is a decentralized infrastructure designed to support Real-World Asset (RWA) issuers, startups, and DAOs building on **KiiChain**.

It allows anyone to deploy secure, immutable **Vesting Vaults** for team members, investors, or treasury management without writing a single line of code. The platform utilizes a **Smart Factory Pattern** to ensure all deployed vaults are standardized, secure (based on OpenZeppelin), and natively discoverable on-chain.

## ✨ Key Features

### 🏗️ for Issuers (Builders)
* **Instant Deployment:** Create a vesting contract in seconds.
* **Flexible Schedules:** Set custom **Duration** and **Cliff (Delay)** periods.
* **Factory Pattern:** Low gas costs via a central factory contract.
* **Trustless:** The vesting logic is immutable; no admin can pause or revoke tokens once deployed.

### 💰 for Beneficiaries (Users)
* **Auto-Discovery:** No need to remember contract addresses. Connect your wallet, and the DApp automatically fetches all your vaults from the blockchain.
* **Vault Finder:** Search for vaults belonging to any wallet address.
* **Real-Time Dashboard:** Visual progress bars, live unlocking stats, and one-click claiming.
* **Multi-Vault Management:** Manage multiple vesting schedules from a single interface.

---

## ⚙️ Technical Architecture

The project consists of two main components:

### 1. Smart Contracts (Solidity)
* **`KiiVestingFactory`:** The main entry point. It deploys new vaults and maintains a **native on-chain registry** (`mapping(address => address[])`) linking users to their vaults. This eliminates the need for off-chain indexing or complex graph queries.
* **`VestingWallet`:** Each vault is an instance of OpenZeppelin's standard `VestingWallet`, ensuring battle-tested security for locking funds.

### 2. Frontend (Next.js)
* Built with **Next.js 14**, **Tailwind CSS**, and **RainbowKit**.
* Uses **Wagmi/Viem** for direct blockchain interaction.
* Features a responsive, dark-mode UI optimized for KiiChain branding.

---

## ⛓️ Deployed Contracts (Oro Testnet)

| Contract | Address |
| :--- | :--- |
| **Factory Contract** | [`0xBE25A344Be9f3Aa1BEfb22E843A16Ab1223Bb013`](https://testnet.oro.kiivalidator.com/address/0xBE25A344Be9f3Aa1BEfb22E843A16Ab1223Bb013) |
| **Network** | KiiChain Oro Testnet (Chain ID: 1336) |

---

## 🚀 Getting Started (Local Development)

Follow these steps to run the project locally:

### Prerequisites
* Node.js & npm installed.
* Git installed.

### Installation

1.  **Clone the repository:**
    ```bash
    git clone [https://github.com/Laycryp/kii-vesting-portal.git](https://github.com/Laycryp/kii-vesting-portal.git)
    cd kii-vesting-portal
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the development server:**
    ```bash
    npm run dev
    ```

4.  Open [http://localhost:3000](http://localhost:3000) with your browser.

---

## 🛡️ Security & Audits
* **Standardized Code:** We use OpenZeppelin's `VestingWallet` to minimize smart contract risks.
* **Native Registry:** The factory records deployments on-chain, preventing phishing via fake UI injections.

## 🗺️ Roadmap
* [x] Deploy Factory on Oro Testnet.
* [x] Build UI for Deploying & Claiming.
* [x] Implement On-Chain Vault Discovery.
* [ ] **Phase 2:** Add support for ERC-20 tokens (USDC/ORO).
* [ ] **Phase 3:** Mainnet Launch & Kii-RWA Protocol Integration.

## 📄 License
This project is licensed under the **MIT License**.

---
*Built with ❤️ for the KiiChain Community.*