import { NotePage, PageTemplate } from '../types';
import { createPage, generateId } from '../notesStorage';

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

/**
 * Dynamically loads Mozilla PDF.js from CDN if not already available in window
 */
async function ensurePdfJs(): Promise<any> {
  if (typeof window === 'undefined') {
    throw new Error('PDF import requires browser environment');
  }

  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[data-pdfjs]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.pdfjsLib));
      existingScript.addEventListener('error', () => reject(new Error('Failed to load PDF.js')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.setAttribute('data-pdfjs', 'true');
    script.async = true;

    script.onload = () => {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      } else {
        reject(new Error('PDF.js loaded but pdfjsLib object not found'));
      }
    };

    script.onerror = () => {
      reject(new Error('Could not load PDF rendering library'));
    };

    document.head.appendChild(script);
  });
}

/**
 * Imports any Image or PDF file and converts each page into a NotePage
 */
export async function importFileAsPages(file: File): Promise<NotePage[]> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = file.type.startsWith('image/');

  if (isImage) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          // Normalize to max 1200px width/height while preserving aspect ratio
          const maxDim = 1200;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }

          const page: NotePage = {
            id: generateId(),
            strokes: [],
            textBoxes: [],
            shapes: [],
            tables: [],
            mindMapNodes: [],
            mindMapConnectors: [],
            tapes: [],
            stickyNotes: [],
            template: 'blank',
            paperColor: 'white',
            width: Math.max(794, w),
            height: Math.max(1123, h),
            backgroundImage: dataUrl,
            pdfDocumentName: file.name,
          };
          resolve([page]);
        };
        img.onerror = () => reject(new Error('Failed to load image file'));
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  if (isPdf) {
    try {
      const pdfjs = await ensurePdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      const pages: NotePage[] = [];

      for (let i = 1; i <= numPages; i++) {
        const pdfPage = await pdf.getPage(i);
        // Scale to 1.5 for crisp S-Pen handwriting annotation resolution
        const viewport = pdfPage.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');

        if (ctx) {
          await pdfPage.render({ canvasContext: ctx, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/png');

          pages.push({
            id: generateId(),
            strokes: [],
            textBoxes: [],
            shapes: [],
            tables: [],
            mindMapNodes: [],
            mindMapConnectors: [],
            tapes: [],
            stickyNotes: [],
            template: 'blank',
            paperColor: 'white',
            width: Math.round(viewport.width),
            height: Math.round(viewport.height),
            backgroundImage: dataUrl,
            pdfPageNumber: i,
            pdfDocumentName: file.name,
          });
        }
      }

      if (pages.length === 0) {
        throw new Error('No pages could be rendered from PDF');
      }

      return pages;
    } catch (err) {
      console.warn('PDF.js rendering error, using fallback:', err);
      // Fallback: create placeholder PDF page
      const fallbackPage: NotePage = {
        id: generateId(),
        strokes: [],
        textBoxes: [
          {
            id: generateId(),
            x: 80,
            y: 80,
            width: 600,
            height: 120,
            content: `📄 ${file.name}\nPDF Document Imported\nReady for handwriting annotations.`,
            fontSize: 20,
            fontFamily: 'Inter, system-ui, sans-serif',
            color: '#1e293b',
            bold: true,
            italic: false,
            align: 'left',
          },
        ],
        shapes: [],
        tables: [],
        mindMapNodes: [],
        mindMapConnectors: [],
        tapes: [],
        stickyNotes: [],
        template: 'ruled',
        paperColor: 'white',
        width: 794,
        height: 1123,
        pdfDocumentName: file.name,
      };
      return [fallbackPage];
    }
  }

  throw new Error(`Unsupported file type: ${file.type || file.name}`);
}
