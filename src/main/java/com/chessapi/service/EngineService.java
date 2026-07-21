package com.chessapi.service;

import java.io.*;

public class EngineService {

    private static final String STOCKFISH_PATH = "D:/stockfish/stockfish.exe";

    public String evaluate(String fen) {
        try {
            Process process = new ProcessBuilder(STOCKFISH_PATH).start();

            BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()));
            BufferedWriter writer = new BufferedWriter(
                    new OutputStreamWriter(process.getOutputStream()));

            // 🔥 Initialize engine
            writer.write("uci\n");
            writer.flush();

            waitFor(reader, "uciok");

            writer.write("isready\n");
            writer.flush();

            waitFor(reader, "readyok");

            // 🔥 NEW GAME (IMPORTANT)
            writer.write("ucinewgame\n");
            writer.flush();

            // 🔥 Set position
            writer.write("position fen " + fen + "\n");
            writer.flush();

            // 🔥 Go depth (increase for better results)
            writer.write("go depth 15\n");
            writer.flush();

            String bestMove = "";
            String eval = "";

            String line;

            while ((line = reader.readLine()) != null) {

                if (line.startsWith("info depth")) {
                    if (line.contains("score cp")) {
                        eval = line.split("score cp ")[1].split(" ")[0];
                    } else if (line.contains("score mate")) {
                        eval = "M" + line.split("score mate ")[1].split(" ")[0];
                    }
                }

                if (line.startsWith("bestmove")) {
                    bestMove = line.split(" ")[1];
                    break;
                }
            }

            process.destroy();

            return "{ \"bestMove\": \"" + bestMove + "\", \"eval\": \"" + eval + "\" }";

        } catch (Exception e) {
            e.printStackTrace();
            return "{ \"error\": \"Engine failed\" }";
        }
    }

    private void waitFor(BufferedReader reader, String token) throws IOException {
        String line;
        while ((line = reader.readLine()) != null) {
            if (line.contains(token)) break;
        }
    }
}
