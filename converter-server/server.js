const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const sharp = require('sharp');
const { PDFDocument, StandardFonts } = require('pdf-lib');

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// Set up storage for uploaded files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// Helper to clean up files
const cleanup = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error('Error cleaning up file:', filePath, err);
    }
  }
};

app.post('/convert', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded.');
  }

  const { targetFormat } = req.body;
  const inputPath = req.file.path;
  const inputExt = path.extname(req.file.originalname).toLowerCase().substring(1);
  const outputName = `${path.parse(req.file.originalname).name}_converted.${targetFormat}`;
  const outputPath = path.join(__dirname, 'uploads', outputName);

  console.log(`Converting ${inputExt} to ${targetFormat}...`);

  try {
    // 1. Image Conversion (PNG <-> JPG)
    if (['png', 'jpg', 'jpeg'].includes(inputExt) && ['png', 'jpg', 'jpeg'].includes(targetFormat)) {
      await sharp(inputPath).toFile(outputPath);
    }
    // 2. Text to PDF
    else if (inputExt === 'txt' && targetFormat === 'pdf') {
      const text = fs.readFileSync(inputPath, 'utf8');
      const pdfDoc = await PDFDocument.create();
      let page = pdfDoc.addPage();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const { width, height } = page.getSize();
      
      const fontSize = 12;
      const margin = 50;
      const maxWidth = width - margin * 2;
      
      const lines = text.split('\n');
      let y = height - margin;
      
      for (const line of lines) {
        if (y < margin) {
            page = pdfDoc.addPage();
            y = height - margin;
        }
        // Safe characters for Helvetica
        const safeLine = line.replace(/[^\x20-\x7E\n]/g, ''); 
        page.drawText(safeLine, { x: margin, y, size: fontSize, font });
        y -= fontSize * 1.5;
      }
      
      const pdfBytes = await pdfDoc.save();
      fs.writeFileSync(outputPath, pdfBytes);
    }
    // 3. DOCX/PDF via LibreOffice (REQUIRES LIBREOFFICE INSTALLED ON SYSTEM)
    else if ((inputExt === 'docx' && targetFormat === 'pdf') || (inputExt === 'pdf' && targetFormat === 'docx')) {
      // Note: On Windows this might be 'soffice' or path to 'soffice.exe'
      const command = `soffice --headless --convert-to ${targetFormat} --outdir "${path.join(__dirname, 'uploads')}" "${inputPath}"`;
      
      await new Promise((resolve, reject) => {
        exec(command, (error, stdout, stderr) => {
          if (error) {
            console.error('LibreOffice Execution Error:', stderr);
            return reject(new Error('LibreOffice is not installed or failed to convert.'));
          }
          resolve();
        });
      });
      
      // LibreOffice names output same as input filename but with new extension
      const loOutputFileName = path.parse(req.file.filename).name + '.' + targetFormat;
      const loOutputPath = path.join(__dirname, 'uploads', loOutputFileName);
      
      if (fs.existsSync(loOutputPath)) {
        fs.renameSync(loOutputPath, outputPath);
      } else {
          throw new Error('Produced file not found. Ensure LibreOffice is installed correctly.');
      }
    }
    else {
      throw new Error(`Unsupported conversion: ${inputExt} to ${targetFormat}`);
    }

    // Send the converted file
    res.download(outputPath, outputName, (err) => {
      // Cleanup files after sending
      cleanup(inputPath);
      cleanup(outputPath);
    });

  } catch (error) {
    console.error('Conversion Failure:', error);
    cleanup(inputPath);
    res.status(500).send('Conversion failed: ' + error.message);
  }
});

app.listen(port, () => {
  console.log(`Converter backend running at http://localhost:${port}`);
});
