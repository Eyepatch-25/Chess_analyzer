package com.chessapi.controller;

import com.chessapi.service.EngineService;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;

import java.io.IOException;

@WebServlet("/eval")
public class ChessServlet extends HttpServlet {

    private EngineService engineService;

    @Override
    public void init() {
        engineService = new EngineService();
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws IOException {

        String fen = request.getParameter("fen");

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        if (fen == null || fen.isEmpty()) {
            response.getWriter().write("{\"error\":\"Missing FEN\"}");
            return;
        }

        String result = engineService.evaluate(fen);
        response.getWriter().write(result);
    }
}