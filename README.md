# Chess Analyzer- Grandmaster

A chess web app with Stockfish engine analysis.

## Requirements
- Java
- Apache Tomcat
- Stockfish engine

## Setup

### 1. Download Stockfish
Download from https://stockfishchess.org/download/ and place `stockfish.exe` anywhere on your machine.

### 2. Set Environment Variable
- Open Windows search → "Environment Variables"
- Under User Variables → New
- Name: `STOCKFISH_PATH`
- Value: full path to your `stockfish.exe` (e.g. `D:/stockfish/stockfish.exe`)

### 3. Deploy
- Deploy the project to Apache Tomcat
- Open `http://localhost:8080/chess-api/`