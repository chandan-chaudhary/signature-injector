import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PDFDocument } from "pdf-lib";
import mongoose from "mongoose";
import { PdfRecord } from "./models/PdfRecord.js";
import { calculateSHA256 } from "./utils/crypto.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI as string;

app.use(cors());
app.use(express.json({ limit: "25mb" }));

async function connectDb() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");
}

connectDb().catch((err) => {
  console.error("Mongo connect error", err);
});

type SignCoordinates = {
  page?: number;
  x: number;
  y: number;
  width: number;
  height: number;
  pageRenderWidth: number;
  pageRenderHeight: number;
};

app.post("/sign-pdf", async (req: Request, res: Response) => {
  try {
    const { pdfBase64, signatureBase64, coordinates } = req.body as {
      pdfBase64?: string;
      signatureBase64?: string;
      coordinates?: SignCoordinates;
    };

    if (!pdfBase64 || !signatureBase64 || !coordinates) {
      return res.status(400).json({
        error: "pdfBase64, signatureBase64 and coordinates are required",
      });
    }

    const {
      page = 1,
      x,
      y,
      width,
      height,
      pageRenderWidth,
      pageRenderHeight,
    } = coordinates;
    if (
      [x, y, width, height, pageRenderWidth, pageRenderHeight].some(
        (v) => v === undefined,
      )
    ) {
      return res.status(400).json({
        error:
          "coordinates must include x,y,width,height,pageRenderWidth,pageRenderHeight",
      });
    }

    let rawPdfBase64 = pdfBase64;
    const pdfDataUriMatch = pdfBase64.match(
      /^data:application\/pdf;base64,(.*)$/,
    );
    if (pdfDataUriMatch) {
      rawPdfBase64 = pdfDataUriMatch[1];
    }

    const pdfBytes = Buffer.from(rawPdfBase64, "base64");

    //hashing original pdf
    const originalPdfHash = calculateSHA256(pdfBytes);
    console.log("Original PDF Hash:", originalPdfHash);

    const pdfDoc = await PDFDocument.load(pdfBytes);
    console.log(pdfDoc);

    // parse base64
    let rawBase64 = signatureBase64;
    let imageType = "png";
    const dataUriMatch = signatureBase64.match(
      /^data:(image\/(png|jpeg|jpg));base64,(.*)$/,
    );
    if (dataUriMatch) {
      imageType = dataUriMatch[2] === "jpeg" ? "jpeg" : dataUriMatch[2];
      rawBase64 = dataUriMatch[3];
    } else if (signatureBase64.startsWith("/9j/")) {
      imageType = "jpeg";
    }

    const imageBytes = Buffer.from(rawBase64, "base64");
    const embeddedImage =
      imageType === "jpeg" || imageType === "jpg"
        ? await pdfDoc.embedJpg(imageBytes)
        : await pdfDoc.embedPng(imageBytes);

    const imgDims = embeddedImage.scale(1);
    const imgWidthPx = imgDims.width;
    const imgHeightPx = imgDims.height;

    const targetPageIndex = Math.max(
      0,
      Math.min(pdfDoc.getPageCount() - 1, page - 1),
    );
    const pdfPage = pdfDoc.getPage(targetPageIndex);
    const { width: pdfPageWidth, height: pdfPageHeight } = pdfPage.getSize();

    const boxX = (x / pageRenderWidth) * pdfPageWidth;
    const boxYTop = (y / pageRenderHeight) * pdfPageHeight;
    const boxWidthPdf = (width / pageRenderWidth) * pdfPageWidth;
    const boxHeightPdf = (height / pageRenderHeight) * pdfPageHeight;
    const boxY = pdfPageHeight - boxYTop - boxHeightPdf;

    const scale = Math.min(
      boxWidthPdf / imgWidthPx,
      boxHeightPdf / imgHeightPx,
      1,
    );
    const drawWidth = imgWidthPx * scale;
    const drawHeight = imgHeightPx * scale;
    const drawX = boxX + (boxWidthPdf - drawWidth) / 2;
    const drawY = boxY + (boxHeightPdf - drawHeight) / 2;

    pdfPage.drawImage(embeddedImage, {
      x: drawX,
      y: drawY,
      width: drawWidth,
      height: drawHeight,
    });

    const signedPdfBytes = await pdfDoc.save();

    // hashing signed pdf
    const signedPdfHash = calculateSHA256(Buffer.from(signedPdfBytes));
    console.log("Signed PDF Hash:", signedPdfHash);

    const filename = `signed-${Date.now()}.pdf`;
    const signedAt = new Date();

    const record = await PdfRecord.create({
      originalPdfId: filename,
      coordinates,
      originalPdfHash,
      signedPdfHash,
      signedAt,
    });

    return res.json({
      signedPdfBase64: Buffer.from(signedPdfBytes).toString("base64"),
      id: record._id,
      originalPdfHash,
      signedPdfHash,
      filename,
    });
  } catch (err: any) {
    console.error("Error in /sign-pdf", err);
    return res
      .status(500)
      .json({ error: "internal_error", details: err?.message || String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Signature injector server running on http://localhost:${PORT}`);
});
