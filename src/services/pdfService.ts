import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PurchaseOrder } from "../types";

export const generateOrderPDF = async (order: PurchaseOrder) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const W = 210;
  const M = 15;
  const dateStr = order.date ? new Date(order.date).toLocaleDateString("fr-DZ", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }) : "";

  // Helper to load image as base64
  const loadImage = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = url;
    });
  };

  // --- HEADER ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 30);
  doc.text("RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE", W / 2, 15, { align: "center" });
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("MINISTÈRE DE LA SANTÉ", W / 2, 20, { align: "center" });

  // Add Logo
  try {
    const logoUrl = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Seal_of_Algeria.svg/240px-Seal_of_Algeria.svg.png";
    const base64Logo = await loadImage(logoUrl);
    doc.addImage(base64Logo, "PNG", M, 10, 20, 20);
  } catch (e) {
    console.error("Could not add logo to PDF", e);
  }

  // Hospital Info (Left)
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("Direction de la Santé de Sidi Bel Abbès", M, 38);
  doc.text("Hôpital Mixte Tabia", M, 43);
  doc.setFont("helvetica", "normal");
  doc.text("Défunt Moudjahid Bouras Miloud", M, 47);
  doc.text("Service Pharmacie Centrale", M, 51);

  // Date & Ref (Right)
  doc.setFontSize(9);
  doc.text(`Le : ${dateStr}`, W - M, 43, { align: "right" });
  if (order.internalRef) {
    doc.text(`Réf : ${order.internalRef}`, W - M, 48, { align: "right" });
  }

  // --- TITLE ---
  const titleY = 65;
  doc.setFillColor(0, 120, 110); // Teal background
  doc.rect(M, titleY, W - 2 * M, 12, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(`BON DE COMMANDE N° ${order.orderNumber}`, W / 2, titleY + 8, { align: "center" });

  // --- SUPPLIER ---
  const supplierY = 85;
  doc.setDrawColor(0, 120, 110);
  doc.setLineWidth(0.5);
  doc.line(M, supplierY, M, supplierY + 10); // Left accent line
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(50, 50, 50);
  doc.text("À L'ATTENTION DE :", M + 3, supplierY + 3);
  doc.setFontSize(11);
  doc.setTextColor(0, 120, 110);
  doc.text(order.supplier.toUpperCase(), M + 3, supplierY + 9);

  // --- TABLE ---
  const tableY = 105;
  const tableBody = order.items
    .filter(item => item.designation.trim() !== "")
    .map((item, i) => [
      (i + 1).toString().padStart(2, '0'),
      item.designation,
      item.unit || "-",
      item.quantity || "-",
      item.observation || "-"
    ]);

  autoTable(doc, {
    startY: tableY,
    head: [["N°", "Désignation", "Unité", "Quantité", "Observation"]],
    body: tableBody,
    margin: { left: M, right: M },
    styles: { 
      font: "helvetica", 
      fontSize: 9, 
      cellPadding: 4,
      textColor: [40, 40, 40],
      lineColor: [220, 220, 220],
      lineWidth: 0.1,
    },
    headStyles: { 
      fillColor: [245, 245, 245], 
      textColor: [0, 120, 110], 
      fontStyle: "bold", 
      fontSize: 9, 
      halign: "center",
      lineColor: [0, 120, 110],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 12, fontStyle: "bold" },
      1: { cellWidth: "auto" },
      2: { halign: "center", cellWidth: 25 },
      3: { halign: "center", cellWidth: 25, fontStyle: "bold" },
      4: { cellWidth: 45 }
    },
    alternateRowStyles: { fillColor: [252, 252, 252] },
    theme: "grid"
  });

  let finalY = (doc as any).lastAutoTable.finalY + 10;

  // --- OBSERVATIONS ---
  if (order.observations) {
    if (finalY > 240) { doc.addPage(); finalY = 20; }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(0, 120, 110);
    doc.text("Observations :", M, finalY);
    
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
    const splitObs = doc.splitTextToSize(order.observations, W - 2 * M);
    doc.text(splitObs, M, finalY + 5);
    finalY += (splitObs.length * 5) + 5;
  }

  // --- SIGNATURES ---
  const sigY = Math.max(finalY + 15, 220); // Push to bottom if space allows
  let actualSigY = sigY;
  if (sigY > 260) { 
    doc.addPage(); 
    actualSigY = 30; 
  }
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 30, 30);
  
  doc.text("Le Chef de Service Pharmacie", M + 10, actualSigY, { align: "left" });
  doc.text("Le Directeur de l'Hôpital", W - M - 10, actualSigY, { align: "right" });

  // --- FOOTER ---
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.2);
    doc.line(M, 285, W - M, 285);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(`Hôpital Mixte Tabia - Service Pharmacie Centrale | Bon de commande généré le ${new Date().toLocaleDateString('fr-DZ')}`, M, 290);
    doc.text(`Page ${i} / ${pageCount}`, W - M, 290, { align: "right" });
  }

  doc.save(`BC_${order.supplier.replace(/\s+/g, '_')}_${order.orderNumber.replace(/\//g, "-")}.pdf`);
};
