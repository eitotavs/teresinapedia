"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";

/**
 * Plano de fundo da capa e da entrada do Especial 01:
 * Ponte Estaiada Mestre Isidoro França (Teresina - PI) sobre o Rio Poti.
 *
 * Arquitetura fiel ao ícone de Teresina:
 * - Torre dupla curva em arco ogival (95 m) convergindo para o topo
 * - Mirante panorâmico horizontal em cápsula com faixa iluminada e mastro
 * - Travessa estrutural superior + leque simétrico de cabos estaiados em 2 planos
 * - Tabuleiro contínuo + pilares + reflexo cintilante nas águas do Rio Poti
 * - Interação sutil com o mouse: paralaxe suave + iluminação cobalto/solar nos cabos
 */
export function PonteEstaiadaBg({ still = false }: { still?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDark = theme === "dark";

    let W = window.innerWidth;
    let H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      x: W * 0.55,
      y: H * 0.42,
      tx: W * 0.55,
      ty: H * 0.42,
      inside: false,
    };

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.inside = true;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    if (!prefersReduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("mouseleave", onPointerLeave);
    }

    let rafId = 0;
    let t = 0;

    const draw = () => {
      if (!prefersReduced) rafId = requestAnimationFrame(draw);
      if (W === 0 || H === 0 || (document.hidden && !prefersReduced)) {
        return;
      }

      if (!prefersReduced) {
        t += 0.01;
      }

      if (!pointer.inside) {
        pointer.tx = W * 0.52 + Math.cos(t * 0.45) * (W * 0.16);
        pointer.ty = H * 0.44 + Math.sin(t * 0.6) * (H * 0.12);
      }

      pointer.x += (pointer.tx - pointer.x) * 0.065;
      pointer.y += (pointer.ty - pointer.y) * 0.065;

      const nx = pointer.x / Math.max(1, W) - 0.5;
      const ny = pointer.y / Math.max(1, H) - 0.5;

      ctx.clearRect(0, 0, W, H);

      // Posicionamento arquitetônico (torre no terço centro-direito, cabos abrindo por toda a capa)
      const scale = Math.min(1.15, Math.max(0.68, Math.min(W / 1280, H / 760)));
      const towerX = W * 0.66 + nx * 16;
      const deckY = H * 0.77 + ny * 6;
      const towerHeight = Math.min(H * 0.64, 490 * scale);
      const topY = deckY - towerHeight;
      const baseSpread = 78 * scale;
      const miranteW = 72 * scale;
      const miranteH = 18 * scale;

      // 1. Halo suave atrás do Mirante (toque solar + cobalto)
      const crownGlow = ctx.createRadialGradient(
        towerX,
        topY + miranteH * 0.5,
        6,
        towerX,
        topY + miranteH * 0.5,
        220 * scale
      );
      if (isDark) {
        crownGlow.addColorStop(0, "rgba(245, 158, 11, 0.14)");
        crownGlow.addColorStop(0.45, "rgba(59, 130, 246, 0.10)");
        crownGlow.addColorStop(1, "rgba(59, 130, 246, 0)");
      } else {
        crownGlow.addColorStop(0, "rgba(245, 158, 11, 0.13)");
        crownGlow.addColorStop(0.45, "rgba(37, 99, 235, 0.08)");
        crownGlow.addColorStop(1, "rgba(37, 99, 235, 0)");
      }
      ctx.fillStyle = crownGlow;
      ctx.beginPath();
      ctx.arc(towerX, topY + miranteH * 0.5, 220 * scale, 0, Math.PI * 2);
      ctx.fill();

      // 2. Reflexos sutis nas águas do Rio Poti abaixo do tabuleiro
      const waterStart = deckY + 18 * scale;
      for (let r = 0; r < 8; r++) {
        const ry = waterStart + r * (14 * scale);
        if (ry > H + 10) break;
        const wave = prefersReduced ? 0 : Math.sin(t * 1.8 + r * 0.9) * 18;
        const halfW = Math.max(40, (290 - r * 26) * scale);
        const alpha = (isDark ? 0.16 : 0.14) * (1 - r / 9);
        const wGrad = ctx.createLinearGradient(
          towerX - halfW + wave,
          ry,
          towerX + halfW + wave,
          ry
        );
        wGrad.addColorStop(0, "rgba(59, 130, 246, 0)");
        wGrad.addColorStop(
          0.35,
          isDark
            ? `rgba(59, 130, 246, ${alpha})`
            : `rgba(37, 99, 235, ${alpha})`
        );
        wGrad.addColorStop(
          0.55,
          isDark
            ? `rgba(245, 158, 11, ${alpha * 0.7})`
            : `rgba(217, 119, 6, ${alpha * 0.65})`
        );
        wGrad.addColorStop(1, "rgba(59, 130, 246, 0)");

        ctx.strokeStyle = wGrad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(towerX - halfW + wave, ry);
        ctx.lineTo(towerX + halfW + wave, ry);
        ctx.stroke();
      }

      // 3. Cabos Estaiados em 2 planos (vão principal à esquerda + contra-peso à direita)
      const anchorTopStart = topY + miranteH + 20 * scale;
      const anchorSpan = towerHeight * 0.42;

      const drawCable = (
        ax: number,
        ay: number,
        dx: number,
        dy: number,
        isBackPlane: boolean
      ) => {
        const midX = (ax + dx) * 0.5;
        const midY = (ay + dy) * 0.5;
        const dist = Math.hypot(midX - pointer.x, midY - pointer.y);
        const lit = Math.max(0, 1 - dist / (310 * scale));

        const baseOp = isBackPlane
          ? isDark
            ? 0.09
            : 0.09
          : isDark
          ? 0.16
          : 0.15;
        const totalOp = baseOp + lit * (isBackPlane ? 0.25 : 0.48);

        const grad = ctx.createLinearGradient(ax, ay, dx, dy);
        if (lit > 0.35) {
          grad.addColorStop(
            0,
            isDark
              ? `rgba(251, 191, 36, ${totalOp * 0.9})`
              : `rgba(217, 119, 6, ${totalOp * 0.85})`
          );
          grad.addColorStop(
            0.45,
            isDark
              ? `rgba(96, 165, 250, ${totalOp})`
              : `rgba(37, 99, 235, ${totalOp})`
          );
          grad.addColorStop(1, "rgba(59, 130, 246, 0.04)");
        } else {
          grad.addColorStop(
            0,
            isDark
              ? `rgba(147, 197, 253, ${totalOp})`
              : `rgba(37, 99, 235, ${totalOp})`
          );
          grad.addColorStop(
            0.7,
            isDark
              ? `rgba(59, 130, 246, ${totalOp * 0.72})`
              : `rgba(37, 99, 235, ${totalOp * 0.65})`
          );
          grad.addColorStop(1, "rgba(59, 130, 246, 0.02)");
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = (isBackPlane ? 0.75 : 1.05) + lit * 0.95;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(dx, dy);
        ctx.stroke();
      };

      // 13 cabos principais abrindo para a esquerda (sobre o Rio Poti)
      const leftCables = 13;
      for (let i = 0; i < leftCables; i++) {
        const frac = i / (leftCables - 1);
        const ay = anchorTopStart + frac * anchorSpan;
        const deckDist = (82 + frac * (W * 0.56)) * (scale > 1 ? 1 : 0.95);
        // Plano traseiro (leve deslocamento perspectivo)
        drawCable(
          towerX - 10 * scale,
          ay + 3,
          towerX - deckDist + 14 * scale,
          deckY,
          true
        );
        // Plano frontal
        drawCable(
          towerX - 14 * scale,
          ay,
          towerX - deckDist,
          deckY,
          false
        );
      }

      // 9 cabos de ancoragem abrindo para a direita
      const rightCables = 9;
      for (let i = 0; i < rightCables; i++) {
        const frac = i / (rightCables - 1);
        const ay = anchorTopStart + frac * (anchorSpan * 0.92);
        const deckDist = (76 + frac * (W * 0.34)) * (scale > 1 ? 1 : 0.95);
        drawCable(
          towerX + 10 * scale,
          ay + 3,
          towerX + deckDist - 12 * scale,
          deckY,
          true
        );
        drawCable(
          towerX + 14 * scale,
          ay,
          towerX + deckDist,
          deckY,
          false
        );
      }

      // 4. Pilares da torre curva dupla (geometria ogival característica da Ponte Estaiada de Teresina!)
      const pylonColor = isDark
        ? "rgba(226, 232, 240, 0.34)"
        : "rgba(30, 58, 138, 0.32)";
      const pylonInner = isDark
        ? "rgba(96, 165, 250, 0.22)"
        : "rgba(37, 99, 235, 0.20)";

      // Função que descreve a curva em "S" elegante das duas pernas da torre
      const drawPylonLeg = (side: -1 | 1) => {
        const footX = towerX + side * baseSpread;
        const footY = H + 20;
        const deckPassX = towerX + side * (baseSpread * 0.72);
        const waistY = deckY - towerHeight * 0.44;
        const waistX = towerX + side * (baseSpread * 0.34);
        const crownX = towerX + side * (13 * scale);
        const crownY = topY + miranteH;

        // Traço estrutural principal
        ctx.strokeStyle = pylonColor;
        ctx.lineWidth = 4.2 * scale;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(footX, footY);
        ctx.bezierCurveTo(
          deckPassX,
          deckY - 10,
          waistX,
          waistY,
          crownX,
          crownY
        );
        ctx.stroke();

        // Fio interno luminoso (volume arquitetônico)
        ctx.strokeStyle = pylonInner;
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.moveTo(footX - side * 5 * scale, footY);
        ctx.bezierCurveTo(
          deckPassX - side * 4 * scale,
          deckY - 10,
          waistX - side * 3 * scale,
          waistY,
          crownX - side * 2 * scale,
          crownY
        );
        ctx.stroke();
      };

      drawPylonLeg(-1);
      drawPylonLeg(1);

      // Travessas horizontais da torre (portal acima do tabuleiro e travessa sob o mirante)
      ctx.strokeStyle = pylonColor;
      ctx.lineWidth = 2.4 * scale;
      // Travessa superior (abaixo do mirante)
      ctx.beginPath();
      ctx.moveTo(towerX - 24 * scale, topY + miranteH + 28 * scale);
      ctx.lineTo(towerX + 24 * scale, topY + miranteH + 28 * scale);
      ctx.stroke();
      // Travessa do portal (abaixo dos cabos mais baixos)
      const portalY = deckY - towerHeight * 0.34;
      ctx.beginPath();
      ctx.moveTo(towerX - baseSpread * 0.44, portalY);
      ctx.lineTo(towerX + baseSpread * 0.44, portalY);
      ctx.stroke();

      // 5. Mirante Panorâmico da Ponte Estaiada (cápsula oval horizontal + faixa de vidro iluminada + mastro)
      const mLeft = towerX - miranteW / 2;
      const mTop = topY;

      // Base/teto da cápsula do mirante
      ctx.fillStyle = isDark
        ? "rgba(17, 24, 39, 0.85)"
        : "rgba(30, 58, 138, 0.24)";
      ctx.strokeStyle = isDark
        ? "rgba(147, 197, 253, 0.55)"
        : "rgba(29, 78, 216, 0.52)";
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.roundRect(mLeft, mTop, miranteW, miranteH, miranteH / 2);
      ctx.fill();
      ctx.stroke();

      // Faixa panorâmica de vidro do mirante (brilho solar sutil)
      const glassGrad = ctx.createLinearGradient(mLeft + 8, mTop, mLeft + miranteW - 8, mTop);
      glassGrad.addColorStop(0, "rgba(59, 130, 246, 0.3)");
      glassGrad.addColorStop(0.5, "rgba(251, 191, 36, 0.85)");
      glassGrad.addColorStop(1, "rgba(59, 130, 246, 0.3)");
      ctx.strokeStyle = glassGrad;
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(mLeft + 10 * scale, mTop + miranteH * 0.5);
      ctx.lineTo(mLeft + miranteW - 10 * scale, mTop + miranteH * 0.5);
      ctx.stroke();

      // Mastro / antena superior no centro do mirante
      ctx.strokeStyle = isDark
        ? "rgba(226, 232, 240, 0.45)"
        : "rgba(30, 58, 138, 0.45)";
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(towerX, mTop);
      ctx.lineTo(towerX, mTop - 28 * scale);
      ctx.stroke();

      // Farolzinho de balizamento aéreo no topo do mastro (pulso bem calmo)
      const beaconOp = 0.45 + 0.5 * Math.sin(t * 2.4);
      ctx.fillStyle = `rgba(245, 158, 11, ${beaconOp})`;
      ctx.beginPath();
      ctx.arc(towerX, mTop - 29 * scale, 2.4 * scale, 0, Math.PI * 2);
      ctx.fill();

      // 6. Tabuleiro horizontal da ponte + pilares secundários
      const deckGrad = ctx.createLinearGradient(0, deckY, W, deckY);
      deckGrad.addColorStop(0, "rgba(59, 130, 246, 0.04)");
      deckGrad.addColorStop(
        0.35,
        isDark ? "rgba(147, 197, 253, 0.34)" : "rgba(37, 99, 235, 0.32)"
      );
      deckGrad.addColorStop(
        0.7,
        isDark ? "rgba(226, 232, 240, 0.42)" : "rgba(30, 58, 138, 0.38)"
      );
      deckGrad.addColorStop(1, "rgba(59, 130, 246, 0.06)");

      ctx.strokeStyle = deckGrad;
      ctx.lineWidth = 3.2 * scale;
      ctx.beginPath();
      ctx.moveTo(0, deckY);
      ctx.lineTo(W, deckY);
      ctx.stroke();

      // Linha inferior do caixão do tabuleiro
      ctx.strokeStyle = isDark
        ? "rgba(59, 130, 246, 0.22)"
        : "rgba(37, 99, 235, 0.20)";
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(0, deckY + 6 * scale);
      ctx.lineTo(W, deckY + 6 * scale);
      ctx.stroke();

      // Pulso de luz calmo percorrendo a ponte (estilo farol distante à noite)
      if (!prefersReduced) {
        const pulseX = ((t * 58) % (W + 240)) - 120;
        const pg = ctx.createLinearGradient(pulseX, deckY, pulseX - 95, deckY);
        pg.addColorStop(0, isDark ? "rgba(251, 191, 36, 0.55)" : "rgba(37, 99, 235, 0.45)");
        pg.addColorStop(1, "rgba(59, 130, 246, 0)");
        ctx.strokeStyle = pg;
        ctx.lineWidth = 2.2 * scale;
        ctx.beginPath();
        ctx.moveTo(pulseX, deckY - 1.5);
        ctx.lineTo(pulseX - 95, deckY - 1.5);
        ctx.stroke();
      }

    };

    const observer = new ResizeObserver(() => {
      resize();
      if (prefersReduced) draw();
    });
    observer.observe(canvas);
    resize();
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [still, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none inset-0 z-0 h-full w-full ${still ? "absolute opacity-40 grayscale" : "fixed"}`}
    />
  );
}
