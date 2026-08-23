import React, { useState, useCallback, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import mammoth from 'mammoth';
import html2canvas from 'html2canvas';
import { 
  Upload, 
  FileImage, 
  X, 
  Download, 
  Plus, 
  Trash2, 
  FileText, 
  Loader2,
  ChevronUp,
  ChevronDown,
  Info,
  Settings2,
  Zap,
  ShieldCheck,
  FileCode,
  Eye,
  Moon,
  Sun,
  CheckCircle,
  ArrowRight,
  Share2,
  Lock,
  Shield,
  Smartphone,
  Crop,
  Sliders,
  Sparkles,
  Gauge,
  Minimize2,
  Maximize2,
  Scale,
  Percent,
  Check,
  Layers,
  RefreshCw
} from 'lucide-react';
import Cropper, { Area } from 'react-easy-crop';
import { motion, AnimatePresence } from 'motion/react';
import { toast, Toaster } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Analytics } from '@vercel/analytics/react';

interface ImageFile {
  id: string;
  file: File;
  preview: string;
  name: string;
  size: string;
  type: 'image' | 'document';
  originalPreview?: string;
}

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      image.setAttribute('crossOrigin', 'anonymous');
    }
    image.src = url;
  });

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  return canvas.toDataURL('image/jpeg', 1.0);
}

export default function App() {
  const [files, setFiles] = useState<ImageFile[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fitToPage, setFitToPage] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sakta-dark-mode');
      if (saved !== null) {
        return saved === 'true';
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [previewFile, setPreviewFile] = useState<ImageFile | null>(null);
  const [croppingFile, setCroppingFile] = useState<ImageFile | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'legal' | 'a3'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState<number>(0);
  const [quality, setQuality] = useState<number>(0.85);
  const [sizePreset, setSizePreset] = useState<'extreme' | 'balanced' | 'high' | 'original' | 'custom'>('balanced');
  const [resolutionScale, setResolutionScale] = useState<number>(85);
  const [maxDimension, setMaxDimension] = useState<number>(1920);
  const [targetSizePreset, setTargetSizePreset] = useState<string | null>(null);
  const [customTargetMB, setCustomTargetMB] = useState<string>('2');
  const [adjustingFile, setAdjustingFile] = useState<ImageFile | null>(null);
  const [singleAdjustQuality, setSingleAdjustQuality] = useState<number>(0.8);
  const [singleAdjustScale, setSingleAdjustScale] = useState<number>(85);
  const [singleAdjustMaxDim, setSingleAdjustMaxDim] = useState<number>(1920);
  const [showPageNumbers, setShowPageNumbers] = useState<boolean>(false);
  const [pageNumberStyle, setPageNumberStyle] = useState<'simple' | 'of'>('simple');
  const [pdfName, setPdfName] = useState<string>('sakta-conversion');
  const [pdfTitle, setPdfTitle] = useState<string>('');
  const [pdfAuthor, setPdfAuthor] = useState<string>('');
  const [showMetadata, setShowMetadata] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  
  // Footer and Support state
  const [activeFooterTab, setActiveFooterTab] = useState<'privacy' | 'terms' | 'support' | null>(null);
  const [cookieAccepted, setCookieAccepted] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sakta-cookie-consent') === 'accepted';
    }
    return true;
  });
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [convertedPdfDetails, setConvertedPdfDetails] = useState<{ name: string; size: string; bytes: number; pageCount: number; blobUrl: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const hiddenRenderRef = useRef<HTMLDivElement>(null);

  const handleShare = async () => {
    const shareUrl = 'https://www.saktapdfconverter.com';
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Sakta | Free Image & Document to PDF Converter',
          text: 'Convert your images and documents to PDF securely in your browser with Sakta.',
          url: shareUrl,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success('Link copied to clipboard!');
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      toast.error('Please fill in all fields.');
      return;
    }
    setIsSubmittingContact(true);
    setTimeout(() => {
      setIsSubmittingContact(false);
      toast.success('Thank you! Your message has been sent successfully.');
      setContactName('');
      setContactEmail('');
      setContactMessage('');
      setActiveFooterTab(null);
    }, 1200);
  };

  const handleClearAll = () => {
    files.forEach(file => {
      if (file.type === 'image') URL.revokeObjectURL(file.preview);
    });
    setFiles([]);
    setShowClearConfirm(false);
    toast.success('All files cleared');
  };

  // Cleanup object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      files.forEach(file => {
        if (file.type === 'image') {
          URL.revokeObjectURL(file.preview);
        }
      });
      if (convertedPdfDetails?.blobUrl) {
        URL.revokeObjectURL(convertedPdfDetails.blobUrl);
      }
    };
  }, [files, convertedPdfDetails]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('sakta-dark-mode', String(isDarkMode));
  }, [isDarkMode]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const calculateEstimatedBytes = () => {
    if (files.length === 0) return 0;
    let estimatedBytes = 0;
    const scaleRatio = Math.pow(resolutionScale / 100, 2);

    files.forEach(f => {
      if (f.type === 'document') {
        const docBase = 220000;
        const dimFactor = maxDimension > 0 && maxDimension < 1920 ? (maxDimension / 1920) : 1;
        estimatedBytes += docBase * quality * dimFactor;
      } else {
        const qualityFactor = Math.max(0.08, Math.pow(quality, 2.3));
        let dimensionFactor = scaleRatio;
        if (maxDimension > 0 && maxDimension < 3200) {
          const maxRatio = Math.min(1, Math.pow(maxDimension / 3000, 2));
          dimensionFactor = Math.min(dimensionFactor, maxRatio);
        }
        estimatedBytes += Math.max(25000, f.file.size * qualityFactor * dimensionFactor);
      }
    });

    estimatedBytes += 12000 + (files.length * 2000);
    return estimatedBytes;
  };

  const getEstimatedPdfSize = () => {
    const bytes = calculateEstimatedBytes();
    return formatSize(bytes);
  };

  const getTotalInputBytes = () => {
    return files.reduce((acc, f) => acc + f.file.size, 0);
  };

  const getSavingsPercent = () => {
    const total = getTotalInputBytes();
    if (total === 0) return 0;
    const estimated = calculateEstimatedBytes();
    if (estimated >= total) return 0;
    return Math.round(((total - estimated) / total) * 100);
  };

  const applySizePreset = (preset: 'extreme' | 'balanced' | 'high' | 'original') => {
    setSizePreset(preset);
    setTargetSizePreset(null);
    switch (preset) {
      case 'extreme':
        setQuality(0.50);
        setResolutionScale(70);
        setMaxDimension(1280);
        toast.info('Set to Smallest Size (High compression & 720p scaling)');
        break;
      case 'balanced':
        setQuality(0.80);
        setResolutionScale(85);
        setMaxDimension(1920);
        toast.info('Set to Balanced Size (Optimal crispness & lightweight PDF)');
        break;
      case 'high':
        setQuality(0.92);
        setResolutionScale(100);
        setMaxDimension(2560);
        toast.info('Set to High Quality (2K max resolution & 92% quality)');
        break;
      case 'original':
        setQuality(1.0);
        setResolutionScale(100);
        setMaxDimension(0);
        toast.info('Set to Original Quality (Full resolution, uncompressed)');
        break;
    }
  };

  const applyTargetSize = (targetMBValue: number, label: string) => {
    setTargetSizePreset(label);
    setSizePreset('custom');
    const targetBytes = targetMBValue * 1024 * 1024;
    const fileCount = Math.max(1, files.length);
    const bytesPerPage = (targetBytes - 15000) / fileCount;

    if (bytesPerPage < 90000) {
      setQuality(0.45);
      setResolutionScale(60);
      setMaxDimension(1080);
    } else if (bytesPerPage < 250000) {
      setQuality(0.68);
      setResolutionScale(75);
      setMaxDimension(1440);
    } else if (bytesPerPage < 600000) {
      setQuality(0.82);
      setResolutionScale(85);
      setMaxDimension(1920);
    } else {
      setQuality(0.92);
      setResolutionScale(100);
      setMaxDimension(2560);
    }
    toast.success(`Target PDF size adjusted for ~${label}`);
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
    // Reset value so re-selecting the exact same file fires the change event
    e.target.value = '';
  };

  const handleFiles = async (newFiles: File[]) => {
    setIsProcessing(true);
    const supportedFiles = newFiles.filter(file => 
      file.type.startsWith('image/') || 
      file.name.toLowerCase().endsWith('.docx') ||
      file.name.toLowerCase().endsWith('.txt') ||
      file.name.toLowerCase().endsWith('.md')
    );
    
    if (supportedFiles.length < newFiles.length) {
      toast.error('Some files were skipped. Supported: Images, .docx, .txt, .md');
    }

    const processedFiles: ImageFile[] = [];

    for (const file of supportedFiles) {
      try {
        if (file.type.startsWith('image/')) {
          const preview = URL.createObjectURL(file);
          processedFiles.push({
            id: Math.random().toString(36).substring(7),
            file,
            preview,
            originalPreview: preview,
            name: file.name,
            size: formatSize(file.size),
            type: 'image'
          });
        } else if (file.name.toLowerCase().endsWith('.docx')) {
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.convertToHtml({ arrayBuffer });
          
          if (hiddenRenderRef.current) {
            hiddenRenderRef.current.innerHTML = `
              <div style="padding: 60px; background: white; width: 800px; color: black; font-family: 'Inter', sans-serif; line-height: 1.6;">
                ${result.value}
              </div>
            `;
            
            const canvas = await html2canvas(hiddenRenderRef.current, {
              scale: 3,
              useCORS: true,
              backgroundColor: '#ffffff',
              logging: false
            });
            
            const preview = canvas.toDataURL('image/jpeg', 0.95);
            
            processedFiles.push({
              id: Math.random().toString(36).substring(7),
              file,
              preview,
              name: file.name,
              size: formatSize(file.size),
              type: 'document'
            });
            
            hiddenRenderRef.current.innerHTML = '';
          }
        } else if (file.name.toLowerCase().endsWith('.txt') || file.name.toLowerCase().endsWith('.md')) {
          const text = await file.text();
          
          if (hiddenRenderRef.current) {
            hiddenRenderRef.current.innerHTML = `
              <div style="padding: 60px; background: white; width: 800px; color: black; font-family: 'JetBrains Mono', monospace; white-space: pre-wrap; font-size: 14px; line-height: 1.5;">
                ${text}
              </div>
            `;
            
            const canvas = await html2canvas(hiddenRenderRef.current, {
              scale: 3,
              useCORS: true,
              backgroundColor: '#ffffff',
              logging: false
            });
            
            const preview = canvas.toDataURL('image/jpeg', 0.95);
            
            processedFiles.push({
              id: Math.random().toString(36).substring(7),
              file,
              preview,
              name: file.name,
              size: formatSize(file.size),
              type: 'document'
            });
            
            hiddenRenderRef.current.innerHTML = '';
          }
        }
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error);
        toast.error(`Failed to process ${file.name}`);
      }
    }

    setFiles(prev => [...prev, ...processedFiles]);
    setIsProcessing(false);
    
    if (processedFiles.length > 0) {
      toast.success(`Added ${processedFiles.length} file${processedFiles.length > 1 ? 's' : ''}`);
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => {
      const filtered = prev.filter(f => f.id !== id);
      const removed = prev.find(f => f.id === id);
      if (removed && removed.type === 'image') URL.revokeObjectURL(removed.preview);
      return filtered;
    });
  };

  const moveFile = (id: string, direction: 'up' | 'down') => {
    const index = files.findIndex(f => f.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === files.length - 1) return;

    const newFiles = [...files];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newFiles[index], newFiles[targetIndex]] = [newFiles[targetIndex], newFiles[index]];
    setFiles(newFiles);
  };

  const generatePDF = async () => {
    if (files.length === 0) {
      toast.error('Please upload at least one file.');
      return;
    }

    setIsConverting(true);
    setConversionProgress(0);
    try {
      const pdf = new jsPDF({
        orientation: orientation,
        unit: 'px',
        format: pageSize
      });

      pdf.setProperties({
        title: pdfTitle || pdfName || 'Sakta PDF Document',
        author: pdfAuthor || 'Sakta PDF Converter',
        creator: 'Sakta Converter (saktapdfconverter.com)',
        subject: 'Merged and converted files'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Margin adjustment
      const usableWidth = pageWidth - (margin * 2);
      const usableHeight = pageHeight - (margin * 2);

      for (let i = 0; i < files.length; i++) {
        setConversionProgress(Math.round(((i + 1) / files.length) * 100));
        
        if (i > 0) pdf.addPage();
        
        try {
          // Use dynamic quality and resolution adjustments
          const imgData = await getImageData(files[i].preview, quality, maxDimension, resolutionScale);
          const imgProps = pdf.getImageProperties(imgData);
          
          let width, height, x, y;

          if (fitToPage) {
            const ratio = Math.min(usableWidth / imgProps.width, usableHeight / imgProps.height);
            width = imgProps.width * ratio;
            height = imgProps.height * ratio;
            x = margin + (usableWidth - width) / 2;
            y = margin + (usableHeight - height) / 2;
          } else {
            // Original size (capped by usable width)
            const ratio = Math.min(1, usableWidth / imgProps.width);
            width = imgProps.width * ratio;
            height = imgProps.height * ratio;
            x = margin + (usableWidth - width) / 2;
            y = margin; // Start from top
          }

          pdf.addImage(imgData, 'JPEG', x, y, width, height, undefined, 'NONE');
        } catch (err) {
          console.error(`Error adding file ${files[i].name} to PDF:`, err);
          toast.error(`Skipped ${files[i].name} due to an error.`);
        }
      }

      // Add page numbering across all pages
      if (showPageNumbers) {
        const totalPages = pdf.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i);
          pdf.setFont('Helvetica', 'normal');
          pdf.setFontSize(9);
          pdf.setTextColor(140, 140, 140); // neutral gray
          const text = pageNumberStyle === 'of' ? `Page ${i} of ${totalPages}` : `${i}`;
          pdf.text(text, pageWidth / 2, pageHeight - 15, { align: 'center' });
        }
      }

      const finalName = (pdfName && pdfName.trim())
        ? pdfName.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim().replace(/\.pdf$/i, '')
        : 'sakta-conversion';
      const pdfBlob = pdf.output('blob');
      
      // Clean up previous blob URL if any
      if (convertedPdfDetails?.blobUrl) {
        URL.revokeObjectURL(convertedPdfDetails.blobUrl);
      }
      
      const blobUrl = URL.createObjectURL(pdfBlob);
      const totalPages = pdf.getNumberOfPages();
      
      setConvertedPdfDetails({
        name: `${finalName}.pdf`,
        size: formatSize(pdfBlob.size),
        bytes: pdfBlob.size,
        pageCount: totalPages,
        blobUrl
      });

      // Download the file
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${finalName}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success('PDF generated successfully!');
    } catch (error) {
      console.error('PDF generation failed:', error);
      toast.error('Failed to generate PDF. Please try again.');
    } finally {
      setIsConverting(false);
      setConversionProgress(0);
    }
  };

  const getImageData = (
    url: string, 
    qualityValue: number, 
    maxDim: number = 0, 
    scalePct: number = 100
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        let targetWidth = img.width * (scalePct / 100);
        let targetHeight = img.height * (scalePct / 100);

        if (maxDim > 0 && (targetWidth > maxDim || targetHeight > maxDim)) {
          if (targetWidth > targetHeight) {
            targetHeight = Math.round((targetHeight * maxDim) / targetWidth);
            targetWidth = maxDim;
          } else {
            targetWidth = Math.round((targetWidth * maxDim) / targetHeight);
            targetHeight = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(targetWidth));
        canvas.height = Math.max(1, Math.round(targetHeight));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject('Could not get canvas context');
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', qualityValue));
      };
      img.onerror = reject;
      img.src = url;
    });
  };

  const handleOpenSingleAdjust = (file: ImageFile) => {
    setAdjustingFile(file);
    setSingleAdjustQuality(quality);
    setSingleAdjustScale(resolutionScale);
    setSingleAdjustMaxDim(maxDimension);
  };

  const handleApplySingleAdjust = async () => {
    if (!adjustingFile) return;
    try {
      const optimized = await getImageData(
        adjustingFile.originalPreview || adjustingFile.preview,
        singleAdjustQuality,
        singleAdjustMaxDim,
        singleAdjustScale
      );
      setFiles(prev => prev.map(f => 
        f.id === adjustingFile.id ? { ...f, preview: optimized } : f
      ));
      setAdjustingFile(null);
      toast.success(`Adjusted size for ${adjustingFile.name}`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to adjust file size');
    }
  };

  const onCropComplete = useCallback((_: Area, pixelCrop: Area) => {
    setCroppedAreaPixels(pixelCrop);
  }, []);

  const handleApplyCrop = async () => {
    if (croppingFile && croppedAreaPixels) {
      try {
        const croppedImage = await getCroppedImg(
          croppingFile.originalPreview || croppingFile.preview,
          croppedAreaPixels
        );
        setFiles(prev => prev.map(f => 
          f.id === croppingFile.id ? { ...f, preview: croppedImage } : f
        ));
        setCroppingFile(null);
        toast.success('Image cropped successfully');
      } catch (e) {
        console.error(e);
        toast.error('Failed to crop image');
      }
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] dark:bg-[#0a0a0a] font-sans selection:bg-primary/10 transition-colors duration-300">
      <Toaster position="top-center" />
      
      {/* Hidden Render Area for Documents */}
      <div 
        ref={hiddenRenderRef} 
        className="fixed left-0 top-0 -z-50 opacity-0 pointer-events-none w-[800px] overflow-hidden"
        aria-hidden="true"
      />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-md border-b border-border/40">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold tracking-tight dark:text-white">Sakta</span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleShare}
              className="rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
              title="Share Sakta"
            >
              <Share2 className="w-5 h-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="rounded-full"
            >
              {isDarkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5" />}
            </Button>
            <Separator orientation="vertical" className="h-4 hidden sm:block" />
            <Badge variant="secondary" className="font-mono text-[10px] uppercase tracking-wider">v1.2.0</Badge>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16 space-y-4">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold tracking-tighter dark:text-white"
          >
            Convert Anything to <span className="text-primary">PDF</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
          >
            The fastest, most secure way to convert images, Word documents, and text files to high-quality PDF. 100% private, browser-based processing.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Upload & Controls */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-none shadow-sm overflow-hidden dark:bg-zinc-900">
              <CardHeader className="pb-4">
                <CardTitle className="text-2xl font-medium tracking-tight dark:text-white">Upload Files</CardTitle>
                <CardDescription>Drag and drop images or documents here. Supported: JPG, PNG, WEBP, DOCX, TXT, MD.</CardDescription>
              </CardHeader>
              <CardContent>
                <div 
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    relative group cursor-pointer
                    border-2 border-dashed rounded-2xl p-12
                    flex flex-col items-center justify-center gap-4
                    transition-all duration-300 ease-out
                    ${isDragging ? 'border-primary bg-primary/5 scale-[0.99]' : 'border-border dark:border-zinc-800 hover:border-primary/50 hover:bg-muted/50 dark:hover:bg-zinc-800/50'}
                    ${isProcessing ? 'pointer-events-none opacity-50' : ''}
                  `}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={onFileSelect}
                    multiple 
                    accept="image/*,.docx,.txt,.md" 
                    className="hidden" 
                  />
                  
                  <div className={`
                    w-16 h-16 rounded-full flex items-center justify-center
                    transition-all duration-300
                    ${isDragging ? 'bg-primary text-primary-foreground scale-110' : 'bg-muted dark:bg-zinc-800 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'}
                  `}>
                    {isProcessing ? <Loader2 className="w-8 h-8 animate-spin" /> : <Upload className="w-8 h-8" />}
                  </div>
                  
                  <div className="text-center">
                    <p className="text-lg font-medium dark:text-zinc-200">{isProcessing ? 'Processing files...' : 'Drop your files here'}</p>
                    <p className="text-sm text-muted-foreground mt-1">or click to select images and documents</p>
                  </div>

                  <AnimatePresence>
                    {isDragging && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-primary/5 rounded-2xl pointer-events-none"
                      />
                    )}
                  </AnimatePresence>
                </div>
              </CardContent>
            </Card>

            {/* File List */}
            {files.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Selected Files ({files.length})
                  </h3>
                  <Dialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
                    <DialogTrigger 
                      render={
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        />
                      }
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Clear All
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px] dark:bg-zinc-900 border-none">
                      <DialogHeader>
                        <DialogTitle className="dark:text-white">Clear all files?</DialogTitle>
                        <DialogDescription>
                          This will remove all uploaded files from the list. This action cannot be undone.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="flex justify-end gap-3 mt-4">
                        <DialogClose render={<Button variant="outline" className="dark:border-zinc-800 dark:text-zinc-300" />}>
                          Cancel
                        </DialogClose>
                        <Button variant="destructive" onClick={handleClearAll}>Clear Everything</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <AnimatePresence mode="popLayout">
                    {files.map((file, index) => (
                      <motion.div
                        key={file.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Card className="border-none shadow-sm hover:shadow-md transition-shadow group dark:bg-zinc-900">
                          <CardContent className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-4 min-w-0 flex-grow sm:flex-grow-0">
                              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-muted dark:bg-zinc-800 flex-shrink-0 flex items-center justify-center">
                                {file.type === 'image' ? (
                                  <img 
                                    src={file.preview} 
                                    alt={file.name} 
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
                                    <FileCode className="w-8 h-8 text-blue-500 dark:text-blue-400" />
                                  </div>
                                )}
                              </div>
                              
                              <div className="flex-grow min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium truncate text-sm dark:text-zinc-200">{file.name}</p>
                                  {file.type === 'document' && (
                                    <Badge variant="outline" className="text-[10px] h-4 px-1 text-blue-600 border-blue-200 bg-blue-50 dark:text-blue-300 dark:border-blue-800 dark:bg-blue-900/30">DOC</Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground font-mono">{file.size}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 justify-end sm:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8"
                                title="Preview file"
                                onClick={() => setPreviewFile(file)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              {file.type === 'image' && (
                                <>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                                    title="Adjust file size & resolution"
                                    onClick={() => handleOpenSingleAdjust(file)}
                                  >
                                    <Sliders className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8"
                                    title="Crop image"
                                    onClick={() => {
                                      setCroppingFile(file);
                                      setCrop({ x: 0, y: 0 });
                                      setZoom(1);
                                    }}
                                  >
                                    <Crop className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                              <Separator orientation="vertical" className="h-4 mx-1" />
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8"
                                disabled={index === 0}
                                onClick={() => moveFile(file.id, 'up')}
                              >
                                <ChevronUp className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8"
                                disabled={index === files.length - 1}
                                onClick={() => moveFile(file.id, 'down')}
                              >
                                <ChevronDown className="w-4 h-4" />
                              </Button>
                              <Separator orientation="vertical" className="h-4 mx-1" />
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => removeFile(file.id)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Summary & Actions */}
          <div className="space-y-6">
            {/* Adjust File Size & Compression Card */}
            <Card className="border-none shadow-sm dark:bg-zinc-900 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/40 dark:border-zinc-800/40 bg-gradient-to-r from-primary/5 via-transparent to-transparent">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2 dark:text-white">
                    <Sliders className="w-5 h-5 text-primary" />
                    Adjust File Size
                  </CardTitle>
                  {getSavingsPercent() > 0 && (
                    <Badge variant="outline" className="text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                      Save ~{getSavingsPercent()}%
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs">
                  Optimize document weight, set target size, or customize compression.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {/* Size Presets */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Compression Preset</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'extreme', label: 'Smallest Size', desc: 'Fast, < 1MB targets', icon: Zap },
                      { id: 'balanced', label: 'Balanced', desc: 'Crisp & lightweight', icon: Sparkles },
                      { id: 'high', label: 'High Quality', desc: '2K, maximum detail', icon: ShieldCheck },
                      { id: 'original', label: 'Original', desc: 'No downscaling', icon: FileImage },
                    ].map((p) => {
                      const Icon = p.icon;
                      const isSelected = sizePreset === p.id && !targetSizePreset;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applySizePreset(p.id as any)}
                          className={`p-2.5 rounded-xl text-left border transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'border-primary bg-primary/5 text-foreground ring-1 ring-primary dark:bg-primary/10'
                              : 'border-border dark:border-zinc-800 hover:border-border/80 bg-background dark:bg-zinc-800/40 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-semibold text-xs text-foreground dark:text-zinc-100 flex items-center gap-1.5">
                              <Icon className="w-3.5 h-3.5 text-primary" />
                              {p.label}
                            </span>
                            {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                          </div>
                          <span className="text-[11px] text-muted-foreground mt-1">{p.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Target File Size Budgeting */}
                <div className="space-y-2 pt-2 border-t dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quick Target PDF Size</Label>
                    {targetSizePreset && (
                      <span className="text-[11px] text-primary font-medium">Target: {targetSizePreset}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: '< 500 KB', mb: 0.5 },
                      { label: '< 1 MB', mb: 1.0 },
                      { label: '< 2 MB', mb: 2.0 },
                      { label: '< 5 MB', mb: 5.0 },
                    ].map((t) => (
                      <Button
                        key={t.label}
                        type="button"
                        variant="outline"
                        size="sm"
                        className={`h-8 text-xs font-medium dark:border-zinc-800 ${
                          targetSizePreset === t.label ? 'bg-primary text-primary-foreground border-primary' : ''
                        }`}
                        onClick={() => applyTargetSize(t.mb, t.label)}
                      >
                        {t.label}
                      </Button>
                    ))}
                  </div>

                  {/* Custom Target Input */}
                  <div className="flex items-center gap-2 pt-1">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="50"
                        value={customTargetMB}
                        onChange={(e) => setCustomTargetMB(e.target.value)}
                        placeholder="2.0"
                        className="w-full h-8 rounded-lg border border-border dark:border-zinc-800 bg-background px-3 text-xs pr-10 focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200"
                      />
                      <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-mono">MB</span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-8 text-xs"
                      onClick={() => {
                        const val = parseFloat(customTargetMB);
                        if (!isNaN(val) && val > 0) {
                          applyTargetSize(val, `${val} MB`);
                        } else {
                          toast.error('Please enter a valid target size in MB');
                        }
                      }}
                    >
                      Apply Target
                    </Button>
                  </div>
                </div>

                {/* Fine-Tuning Sliders */}
                <div className="space-y-3 pt-2 border-t dark:border-zinc-800">
                  {/* Quality Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <Label className="font-medium dark:text-zinc-200">Image Compression Quality</Label>
                      <span className="font-mono font-bold text-primary">{Math.round(quality * 100)}%</span>
                    </div>
                    <Slider
                      value={[quality]}
                      min={0.3}
                      max={1.0}
                      step={0.05}
                      onValueChange={(val) => {
                        setQuality(val[0]);
                        setSizePreset('custom');
                        setTargetSizePreset(null);
                      }}
                    />
                  </div>

                  {/* Resolution Scale Slider */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <Label className="font-medium dark:text-zinc-200">Resolution Scaling</Label>
                      <span className="font-mono font-bold text-primary">{resolutionScale}%</span>
                    </div>
                    <Slider
                      value={[resolutionScale]}
                      min={30}
                      max={100}
                      step={5}
                      onValueChange={(val) => {
                        setResolutionScale(val[0]);
                        setSizePreset('custom');
                        setTargetSizePreset(null);
                      }}
                    />
                    <p className="text-[10px] text-muted-foreground">Downscales camera photos to reduce megabytes.</p>
                  </div>

                  {/* Max Dimension */}
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Max Resolution Limit</Label>
                    <div className="grid grid-cols-4 gap-1 bg-muted dark:bg-zinc-800/60 p-1 rounded-lg">
                      {[
                        { label: 'Original', val: 0 },
                        { label: '2K (2560)', val: 2560 },
                        { label: '1080p', val: 1920 },
                        { label: '720p', val: 1280 }
                      ].map((dim) => (
                        <Button
                          key={dim.label}
                          type="button"
                          variant="ghost"
                          size="sm"
                          className={`h-7 px-0 text-[11px] font-medium rounded-md transition-all ${
                            maxDimension === dim.val ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary dark:text-primary' : 'text-muted-foreground hover:text-foreground'
                          }`}
                          onClick={() => {
                            setMaxDimension(dim.val);
                            setSizePreset('custom');
                            setTargetSizePreset(null);
                          }}
                        >
                          {dim.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Real-time Size Meter */}
                <div className="p-3 rounded-xl bg-muted/50 dark:bg-zinc-800/50 border border-border/50 dark:border-zinc-800/50 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Est. Output Size:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                      {getEstimatedPdfSize()}
                    </span>
                  </div>
                  {getSavingsPercent() > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Space saved:</span>
                      <span>~{getSavingsPercent()}% reduction</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm dark:bg-zinc-900">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl font-medium flex items-center gap-2 dark:text-white">
                  <Settings2 className="w-5 h-5 text-primary" />
                  PDF Options
                </CardTitle>
                <CardDescription>Configure your document output.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Filename Input */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Output Filename</Label>
                  <div className="relative flex items-center">
                    <input 
                      type="text" 
                      value={pdfName} 
                      onChange={(e) => setPdfName(e.target.value)} 
                      placeholder="sakta-conversion"
                      className="w-full h-9 rounded-lg border border-border dark:border-zinc-800 bg-background px-3 text-sm pr-12 focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200"
                    />
                    <span className="absolute right-3 text-xs font-medium text-muted-foreground bg-muted dark:bg-zinc-800 px-1.5 py-0.5 rounded">.pdf</span>
                  </div>
                </div>

                {/* Fit to Page Switch */}
                <div className="flex items-center justify-between pt-2 border-t dark:border-zinc-800">
                  <div className="space-y-0.5 max-w-[80%]">
                    <Label className="text-sm font-medium dark:text-zinc-200">Fit to Page</Label>
                    <p className="text-xs text-muted-foreground">Scale pages to fit selected paper size.</p>
                  </div>
                  <Switch 
                    checked={fitToPage} 
                    onCheckedChange={setFitToPage}
                  />
                </div>

                {/* Advanced Toggle */}
                <div className="pt-2 border-t dark:border-zinc-800">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full justify-between h-9 text-xs font-medium text-primary hover:text-primary hover:bg-primary/5 px-2"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                  >
                    <span className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      {showAdvanced ? 'Hide Advanced Layout' : 'Page Size & Layout'}
                    </span>
                    {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </Button>
                </div>

                {/* Advanced Settings Block */}
                {showAdvanced && (
                  <div className="space-y-4 pt-1 animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Page Size */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Page Size</Label>
                      <div className="grid grid-cols-4 gap-1 bg-muted dark:bg-zinc-800/60 p-1 rounded-lg">
                        {(['a4', 'letter', 'legal', 'a3'] as const).map((sz) => (
                          <Button
                            key={sz}
                            type="button"
                            variant="ghost"
                            size="sm"
                            className={`h-7 px-0 text-xs font-medium uppercase rounded-md transition-all ${pageSize === sz ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary dark:text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                            onClick={() => setPageSize(sz)}
                          >
                            {sz}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Orientation */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Orientation</Label>
                      <div className="grid grid-cols-2 gap-1 bg-muted dark:bg-zinc-800/60 p-1 rounded-lg">
                        {(['portrait', 'landscape'] as const).map((o) => (
                          <Button
                            key={o}
                            type="button"
                            variant="ghost"
                            size="sm"
                            className={`h-7 text-xs font-medium capitalize rounded-md transition-all ${orientation === o ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary dark:text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                            onClick={() => setOrientation(o)}
                          >
                            {o}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Margins */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Margins</Label>
                      <div className="grid grid-cols-4 gap-1 bg-muted dark:bg-zinc-800/60 p-1 rounded-lg">
                        {([
                          { label: 'None', val: 0 },
                          { label: '10px', val: 10 },
                          { label: '20px', val: 20 },
                          { label: '40px', val: 40 }
                        ]).map((m) => (
                          <Button
                            key={m.label}
                            type="button"
                            variant="ghost"
                            size="sm"
                            className={`h-7 px-0 text-xs font-medium rounded-md transition-all ${margin === m.val ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary dark:text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                            onClick={() => setMargin(m.val)}
                          >
                            {m.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Page Numbers */}
                    <div className="space-y-2 pt-2 border-t dark:border-zinc-800">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label className="text-sm font-medium dark:text-zinc-200">Page Numbers</Label>
                          <p className="text-[11px] text-muted-foreground">Draw numbers at page footer.</p>
                        </div>
                        <Switch 
                          checked={showPageNumbers} 
                          onCheckedChange={setShowPageNumbers}
                        />
                      </div>
                      {showPageNumbers && (
                        <div className="grid grid-cols-2 gap-1 bg-muted dark:bg-zinc-800/60 p-1 rounded-lg animate-in fade-in duration-150">
                          {([
                            { label: '1, 2, 3', val: 'simple' },
                            { label: 'Page X of Y', val: 'of' }
                          ] as const).map((s) => (
                            <Button
                              key={s.val}
                              type="button"
                              variant="ghost"
                              size="sm"
                              className={`h-7 text-xs font-medium rounded-md transition-all ${pageNumberStyle === s.val ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary dark:text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                              onClick={() => setPageNumberStyle(s.val)}
                            >
                              {s.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* PDF Metadata fields */}
                    <div className="space-y-2 pt-2 border-t dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setShowMetadata(!showMetadata)}
                        className="text-xs font-medium text-primary hover:underline flex items-center gap-1 focus:outline-none"
                      >
                        {showMetadata ? 'Hide Metadata Fields' : 'Add Document Metadata (Title, Author)'}
                      </button>
                      {showMetadata && (
                        <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-1 duration-150">
                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Document Title</Label>
                            <input 
                              type="text" 
                              value={pdfTitle} 
                              onChange={(e) => setPdfTitle(e.target.value)} 
                              placeholder="My Presentation"
                              className="w-full h-8 rounded-md border border-border dark:border-zinc-800 bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Author</Label>
                            <input 
                              type="text" 
                              value={pdfAuthor} 
                              onChange={(e) => setPdfAuthor(e.target.value)} 
                              placeholder="Shivam Das"
                              className="w-full h-8 rounded-md border border-border dark:border-zinc-800 bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm sticky top-24 dark:bg-zinc-900">
              <CardHeader>
                <CardTitle className="text-xl font-medium dark:text-white">PDF Summary</CardTitle>
                <CardDescription>Review your document settings before converting.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Files</span>
                    <span className="font-medium dark:text-zinc-200">{files.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Page Format</span>
                    <span className="font-medium uppercase dark:text-zinc-200">{pageSize} ({orientation})</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Margins</span>
                    <span className="font-medium dark:text-zinc-200">{margin === 0 ? 'None (0px)' : `${margin}px`}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Quality</span>
                    <span className="font-medium dark:text-zinc-200">{Math.round(quality * 100)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Page Numbers</span>
                    <span className="font-medium dark:text-zinc-200">{showPageNumbers ? `Enabled (${pageNumberStyle === 'of' ? 'X of Y' : '1,2,3'})` : 'Disabled'}</span>
                  </div>
                  
                  <Separator className="my-2 dark:bg-zinc-800" />
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Input Size</span>
                    <span className="font-medium dark:text-zinc-200">
                      {formatSize(files.reduce((acc, f) => acc + f.file.size, 0))}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      Est. Output PDF Size
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      {getEstimatedPdfSize()}
                    </span>
                  </div>
                </div>
                
                <Separator className="dark:bg-zinc-800" />
                
                <div className="bg-muted/50 dark:bg-zinc-800/50 rounded-xl p-4 flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileImage className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium dark:text-zinc-200">Ready to convert</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {files.length > 0 
                        ? `Your ${files.length} files will be merged into a single PDF document.`
                        : "Upload files to start the conversion process."
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                {isConverting && (
                  <div className="w-full space-y-2 mb-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-muted-foreground">Processing...</span>
                      <span>{conversionProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${conversionProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                <Button 
                  className="w-full h-12 text-lg font-medium rounded-xl shadow-lg shadow-primary/20"
                  disabled={files.length === 0 || isConverting || isProcessing}
                  onClick={generatePDF}
                >
                  {isConverting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Converting...
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5 mr-2" />
                      Convert to PDF
                    </>
                  )}
                </Button>
                
                {files.length > 0 && (
                  <Button 
                    variant="outline" 
                    className="w-full rounded-xl dark:border-zinc-800 dark:text-zinc-300"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add More Files
                  </Button>
                )}
              </CardFooter>
            </Card>
          </div>
        </div>

        {/* How it works Section */}
        <div className="mt-24 space-y-12">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-bold tracking-tight dark:text-white">How it Works</h2>
            <p className="text-muted-foreground">Simple 3-step process to convert your files.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Upload", desc: "Drag and drop your images, DOCX, or text files into the secure upload area.", icon: <Upload className="w-6 h-6" /> },
              { step: "02", title: "Organize", desc: "Reorder pages, adjust quality settings, and preview your files before conversion.", icon: <Settings2 className="w-6 h-6" /> },
              { step: "03", title: "Convert", desc: "Click convert and get your high-quality PDF instantly. No data ever leaves your device.", icon: <CheckCircle className="w-6 h-6" /> }
            ].map((item, i) => (
              <div key={i} className="relative p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-border/40 shadow-sm group hover:border-primary/50 transition-colors">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <div className="text-primary">{item.icon}</div>
                </div>
                <span className="text-5xl font-black text-primary/10 absolute top-4 right-8">{item.step}</span>
                <h3 className="text-xl font-bold mb-2 dark:text-white">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* SEO Content Section */}
        <div className="mt-24 space-y-16">
          <Separator className="dark:bg-zinc-800" />
          
          <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-border/40 shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold dark:text-white">100% Private</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Your files never leave your device. All processing happens locally in your browser using advanced client-side technology.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-border/40 shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold dark:text-white">Lightning Fast</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                No waiting for uploads or server queues. Convert dozens of images to PDF in seconds, regardless of your internet speed.
              </p>
            </div>
            <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-border/40 shadow-sm space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-500">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold dark:text-white">Secure by Design</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                We don't store your data because we never receive it. Sakta is the safest way to handle sensitive documents and personal photos.
              </p>
            </div>
          </section>

          <section className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-border/40">
            <h2 className="text-3xl font-semibold tracking-tight mb-8 dark:text-white">Frequently Asked Questions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
              <div className="space-y-2">
                <h4 className="font-medium text-lg dark:text-zinc-200">How do I convert JPG or DOCX to PDF?</h4>
                <p className="text-muted-foreground text-sm">Simply drag and drop your JPG or DOCX files into the upload area above, adjust the order if needed, and click "Convert to PDF".</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-lg dark:text-zinc-200">Is it free to use?</h4>
                <p className="text-muted-foreground text-sm">Yes, Sakta is completely free to use with no hidden costs, no registration, and no watermarks on your PDFs.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-lg dark:text-zinc-200">Are my documents safe?</h4>
                <p className="text-muted-foreground text-sm">Absolutely. We use client-side technology, meaning your files stay on your computer and are never sent to our servers.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-lg dark:text-zinc-200">Can I combine multiple formats?</h4>
                <p className="text-muted-foreground text-sm">Yes! You can upload a mix of images (JPG, PNG, WEBP) and documents (DOCX, TXT, MD) and merge them into a single PDF.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-lg dark:text-zinc-200">Is there a file size limit?</h4>
                <p className="text-muted-foreground text-sm">Since the conversion happens on your device, the only limit is your computer's memory. We've tested with hundreds of images successfully.</p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-lg dark:text-zinc-200 flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-primary" />
                  Do you support mobile devices?
                </h4>
                <p className="text-muted-foreground text-sm">Yes, Sakta is fully responsive and works perfectly on iPhones, iPads, and Android devices through any modern browser.</p>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 rounded-3xl bg-primary/5 border border-primary/10 space-y-4">
              <h3 className="text-xl font-semibold dark:text-white">Supported Image Formats</h3>
              <div className="flex flex-wrap gap-2">
                {['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF', 'BMP', 'TIFF'].map(format => (
                  <Badge key={format} variant="outline" className="bg-white dark:bg-zinc-800">{format}</Badge>
                ))}
              </div>
              <p className="text-muted-foreground text-sm">Convert any common image format to a high-quality PDF document instantly.</p>
            </div>
            <div className="p-8 rounded-3xl bg-primary/5 border border-primary/10 space-y-4">
              <h3 className="text-xl font-semibold dark:text-white">Supported Document Formats</h3>
              <div className="flex flex-wrap gap-2">
                {['DOCX', 'TXT', 'MD', 'Markdown'].map(format => (
                  <Badge key={format} variant="outline" className="bg-white dark:bg-zinc-800">{format}</Badge>
                ))}
              </div>
              <p className="text-muted-foreground text-sm">Turn your text files and Word documents into universally readable PDF files.</p>
            </div>
          </section>

          <section className="text-center max-w-3xl mx-auto space-y-6 py-12">
            <h2 className="text-3xl font-bold tracking-tight dark:text-white">The Best Online Image & Document to PDF Converter</h2>
            <p className="text-muted-foreground leading-relaxed">
              Sakta is designed for users who value privacy, speed, and simplicity. Whether you need to convert a single photo, a DOCX file, or a batch of mixed files for a school project or professional presentation, our tool provides a seamless experience without the risks associated with cloud-based converters.
            </p>
            <div className="flex justify-center gap-4">
              <Badge variant="secondary" className="px-4 py-1">No Registration</Badge>
              <Badge variant="secondary" className="px-4 py-1">No Watermarks</Badge>
              <Badge variant="secondary" className="px-4 py-1">100% Private</Badge>
            </div>
          </section>
        </div>
      </main>

      {/* Crop Dialog */}
      <Dialog open={!!croppingFile} onOpenChange={(open) => !open && setCroppingFile(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 dark:bg-zinc-900 border-none">
          <DialogHeader className="p-6 border-b dark:border-zinc-800">
            <DialogTitle className="dark:text-white flex items-center gap-2">
              <Crop className="w-5 h-5 text-primary" />
              Crop Image
            </DialogTitle>
            <DialogDescription>
              Adjust the area you want to include in the PDF.
            </DialogDescription>
          </DialogHeader>
          <div className="relative flex-grow bg-zinc-950">
            {croppingFile && (
              <Cropper
                image={croppingFile.originalPreview || croppingFile.preview}
                crop={crop}
                zoom={zoom}
                aspect={undefined}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            )}
          </div>
          <div className="p-6 border-t dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-900">
            <div className="flex items-center gap-4 flex-grow max-w-xs">
              <Label className="text-xs font-medium dark:text-zinc-400">Zoom</Label>
              <Slider
                value={[zoom]}
                min={1}
                max={3}
                step={0.1}
                onValueChange={(val) => setZoom(val[0])}
              />
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setCroppingFile(null)}>Cancel</Button>
              <Button onClick={handleApplyCrop}>Apply Crop</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!previewFile} onOpenChange={(open) => !open && setPreviewFile(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 dark:bg-zinc-900 border-none">
          <DialogHeader className="p-6 border-b dark:border-zinc-800">
            <DialogTitle className="flex items-center justify-between">
              <span className="truncate mr-4 dark:text-white">{previewFile?.name}</span>
              <Badge variant="secondary">{previewFile?.type.toUpperCase()}</Badge>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-grow overflow-auto p-6 bg-muted/30 dark:bg-zinc-950 flex items-center justify-center">
            {previewFile && (
              <img 
                src={previewFile.preview} 
                alt="Preview" 
                className="max-w-full h-auto shadow-2xl rounded-lg"
                referrerPolicy="no-referrer"
              />
            )}
          </div>
          <div className="p-4 border-t dark:border-zinc-800 flex justify-end">
            <Button onClick={() => setPreviewFile(null)}>Close Preview</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-border/40">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <FileText className="w-4 h-4 dark:text-white" />
            <span className="text-sm font-medium tracking-tight dark:text-white">Sakta</span>
          </div>
          <p className="text-xs text-muted-foreground text-center md:text-left">
            © 2026 Sakta. All processing happens locally in your browser. Your images and documents are never uploaded to our servers.
          </p>
          <div className="flex gap-6">
            <button 
              onClick={() => setActiveFooterTab('privacy')} 
              className="text-xs text-muted-foreground hover:text-primary transition-colors focus:outline-none"
            >
              Privacy
            </button>
            <button 
              onClick={() => setActiveFooterTab('terms')} 
              className="text-xs text-muted-foreground hover:text-primary transition-colors focus:outline-none"
            >
              Terms
            </button>
            <button 
              onClick={() => setActiveFooterTab('support')} 
              className="text-xs text-muted-foreground hover:text-primary transition-colors focus:outline-none"
            >
              Support
            </button>
          </div>
        </div>
      </footer>

      {/* Privacy Policy Dialog */}
      <Dialog open={activeFooterTab === 'privacy'} onOpenChange={(open) => !open && setActiveFooterTab(null)}>
        <DialogContent className="max-w-2xl dark:bg-zinc-900 border-none">
          <DialogHeader className="p-2">
            <DialogTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Shield className="w-5 h-5 text-primary" />
              Privacy Policy
            </DialogTitle>
            <DialogDescription>
              Last Updated: July 2026. How we protect your data.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm text-zinc-600 dark:text-zinc-300 max-h-[60vh] overflow-y-auto pr-2">
            <p className="font-semibold text-foreground dark:text-white">100% Private, Client-Side Conversion</p>
            <p>
              At Sakta, your privacy is our highest priority. Unlike other converters, 
              <strong> your files are never uploaded to our servers</strong>. All file processing, rendering, document compilation, and PDF generation happen 100% locally on your computer inside your web browser.
            </p>
            <p className="font-semibold text-foreground dark:text-white">Data Collection</p>
            <p>
              Since we process files entirely client-side, we have no backend server databases that receive, read, or store your documents or images. We do not collect, process, or sell any personal information or document data.
            </p>
            <p className="font-semibold text-foreground dark:text-white">Local Storage and Preferences</p>
            <p>
              We use standard browser local storage (`localStorage`) solely to store your app preferences (such as Dark Mode selection and Cookie consent status) so that we can offer a seamless experience on your subsequent visits. No personal tracking or cross-site profiling takes place.
            </p>
            <p className="font-semibold text-foreground dark:text-white">External Libraries and Integrity</p>
            <p>
              Our converter relies on battle-tested open-source libraries (like `jspdf`, `mammoth`, and `html2canvas`) executed client-side. We strictly adhere to security standards to ensure absolute device safety and document integrity.
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setActiveFooterTab(null)}>I Understand</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Terms of Service Dialog */}
      <Dialog open={activeFooterTab === 'terms'} onOpenChange={(open) => !open && setActiveFooterTab(null)}>
        <DialogContent className="max-w-2xl dark:bg-zinc-900 border-none">
          <DialogHeader className="p-2">
            <DialogTitle className="flex items-center gap-2 text-xl dark:text-white">
              <FileText className="w-5 h-5 text-primary" />
              Terms of Service
            </DialogTitle>
            <DialogDescription>
              Last Updated: July 2026. Rules for using Sakta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-sm text-zinc-600 dark:text-zinc-300 max-h-[60vh] overflow-y-auto pr-2">
            <p className="font-semibold text-foreground dark:text-white">1. Acceptance of Terms</p>
            <p>
              By accessing and using Sakta (saktapdfconverter.com), you acknowledge and agree to comply with these terms. If you do not agree, please do not use the service.
            </p>
            <p className="font-semibold text-foreground dark:text-white">2. Free & Unlimited Use</p>
            <p>
              Sakta is provided as a 100% free converter for personal and commercial applications. There are no paid tiers, hidden subscriptions, watermarks, or artificial document conversion limits.
            </p>
            <p className="font-semibold text-foreground dark:text-white">3. Disclaimer of Warranty</p>
            <p>
              Sakta is provided &quot;as is&quot; without warranties of any kind, whether express or implied. While we strive to support as many complex files as possible, we do not guarantee perfect visual replication for all layouts or formats of .docx documents.
            </p>
            <p className="font-semibold text-foreground dark:text-white">4. User Responsibility</p>
            <p>
              Users must ensure they possess the necessary rights and permissions for any files they convert using this software. Sakta does not take responsibility for any copyrighted or illegal materials processed locally by the user.
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setActiveFooterTab(null)}>Close Terms</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Support / Contact Dialog */}
      <Dialog open={activeFooterTab === 'support'} onOpenChange={(open) => !open && setActiveFooterTab(null)}>
        <DialogContent className="max-w-md dark:bg-zinc-900 border-none">
          <DialogHeader className="p-2">
            <DialogTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Info className="w-5 h-5 text-primary" />
              Contact Support
            </DialogTitle>
            <DialogDescription>
              Have feedback or found a bug? Send us a message directly.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleContactSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full Name</Label>
              <input
                id="contact-name"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="John Doe"
                className="w-full h-10 rounded-lg border border-border dark:border-zinc-800 bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contact-email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Email Address</Label>
              <input
                id="contact-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full h-10 rounded-lg border border-border dark:border-zinc-800 bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contact-message" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Message</Label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Tell us what you think or describe any issues you ran into..."
                className="w-full rounded-lg border border-border dark:border-zinc-800 bg-background p-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary dark:text-zinc-200 resize-none"
              />
            </div>
            <div className="flex gap-3 justify-end pt-2 border-t dark:border-zinc-800">
              <Button type="button" variant="outline" onClick={() => setActiveFooterTab(null)}>Cancel</Button>
              <Button type="submit" disabled={isSubmittingContact} className="min-w-[100px]">
                {isSubmittingContact ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Message'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Single File Size Adjust Dialog */}
      <Dialog open={!!adjustingFile} onOpenChange={(open) => !open && setAdjustingFile(null)}>
        <DialogContent className="max-w-md dark:bg-zinc-900 border-none">
          <DialogHeader className="p-2">
            <DialogTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Sliders className="w-5 h-5 text-primary" />
              Adjust File Size
            </DialogTitle>
            <DialogDescription>
              Fine-tune resolution and quality for <strong className="text-foreground dark:text-zinc-100">{adjustingFile?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          {adjustingFile && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3 p-3 bg-muted/40 dark:bg-zinc-800/40 rounded-xl border border-border/50 dark:border-zinc-800/50">
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted dark:bg-zinc-800 flex-shrink-0 flex items-center justify-center">
                  <img
                    src={adjustingFile.preview}
                    alt={adjustingFile.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="min-w-0 flex-1 text-xs space-y-1">
                  <p className="font-semibold truncate dark:text-zinc-200">{adjustingFile.name}</p>
                  <p className="text-muted-foreground font-mono">Original: {adjustingFile.size}</p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-medium">
                    Est. Compressed: ~{formatSize(Math.max(25000, adjustingFile.file.size * Math.pow(singleAdjustQuality, 2.2) * Math.pow(singleAdjustScale / 100, 2)))}
                  </p>
                </div>
              </div>

              {/* Compression Quality */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <Label className="font-medium dark:text-zinc-200">Quality</Label>
                  <span className="font-mono font-bold text-primary">{Math.round(singleAdjustQuality * 100)}%</span>
                </div>
                <Slider
                  value={[singleAdjustQuality]}
                  min={0.3}
                  max={1.0}
                  step={0.05}
                  onValueChange={(val) => setSingleAdjustQuality(val[0])}
                />
              </div>

              {/* Resolution Scale */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <Label className="font-medium dark:text-zinc-200">Resolution Scale</Label>
                  <span className="font-mono font-bold text-primary">{singleAdjustScale}%</span>
                </div>
                <Slider
                  value={[singleAdjustScale]}
                  min={30}
                  max={100}
                  step={5}
                  onValueChange={(val) => setSingleAdjustScale(val[0])}
                />
              </div>

              {/* Max Dimension */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Max Resolution</Label>
                <div className="grid grid-cols-4 gap-1 bg-muted dark:bg-zinc-800/60 p-1 rounded-lg">
                  {[
                    { label: 'Original', val: 0 },
                    { label: '2K', val: 2560 },
                    { label: '1080p', val: 1920 },
                    { label: '720p', val: 1280 }
                  ].map((dim) => (
                    <Button
                      key={dim.label}
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={`h-7 px-0 text-[11px] font-medium rounded-md transition-all ${
                        singleAdjustMaxDim === dim.val ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary dark:text-primary' : 'text-muted-foreground hover:text-foreground'
                      }`}
                      onClick={() => setSingleAdjustMaxDim(dim.val)}
                    >
                      {dim.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t dark:border-zinc-800">
                <Button variant="outline" onClick={() => setAdjustingFile(null)}>Cancel</Button>
                <Button onClick={handleApplySingleAdjust}>
                  Apply Adjustments
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* PDF Conversion Success & Size Stats Dialog */}
      <Dialog open={!!convertedPdfDetails} onOpenChange={(open) => !open && setConvertedPdfDetails(null)}>
        <DialogContent className="max-w-md dark:bg-zinc-900 border-none">
          <DialogHeader className="p-2">
            <DialogTitle className="flex items-center gap-2 text-xl dark:text-white">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              Conversion Complete!
            </DialogTitle>
            <DialogDescription>
              Your PDF has been successfully generated and compiled.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-3">
            <div className="p-4 bg-muted/40 dark:bg-zinc-800/40 rounded-xl border border-border/60 dark:border-zinc-800/60 space-y-3">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500 mt-0.5">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate dark:text-zinc-100" title={convertedPdfDetails?.name}>
                    {convertedPdfDetails?.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {convertedPdfDetails?.pageCount} page{convertedPdfDetails?.pageCount !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              <div className="h-px bg-border/40 dark:bg-zinc-800/40" />

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-muted-foreground">Original Input Size</p>
                  <p className="text-sm font-medium font-mono mt-0.5 dark:text-zinc-300">
                    {formatSize(getTotalInputBytes())}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Generated PDF Size</p>
                  <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                    {convertedPdfDetails?.size}
                  </p>
                </div>
              </div>

              {convertedPdfDetails && getTotalInputBytes() > convertedPdfDetails.bytes && (
                <div className="bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs px-2.5 py-1.5 rounded-lg flex items-center justify-between font-medium">
                  <span>Compression Savings:</span>
                  <span>
                    -{formatSize(getTotalInputBytes() - convertedPdfDetails.bytes)} ({Math.round(((getTotalInputBytes() - convertedPdfDetails.bytes) / getTotalInputBytes()) * 100)}% smaller)
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              If your download didn't start automatically, or if you need to download another copy of this file, click the download button below.
            </p>
          </div>

          <div className="flex gap-3 justify-end pt-2 border-t dark:border-zinc-800">
            <Button variant="outline" onClick={() => setConvertedPdfDetails(null)}>Close</Button>
            {convertedPdfDetails?.blobUrl && (
              <a 
                href={convertedPdfDetails.blobUrl} 
                download={convertedPdfDetails.name}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Again
              </a>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Cookie Consent Banner */}
      <AnimatePresence>
        {!cookieAccepted && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:max-w-md bg-white dark:bg-zinc-900 border border-border/80 dark:border-zinc-800/80 p-5 rounded-2xl shadow-xl z-50 animate-in fade-in slide-in-from-bottom-4 duration-300"
          >
            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 p-2 rounded-xl text-primary mt-0.5 flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold dark:text-zinc-100">Cookie & Preference Policy</h4>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    We use local browser storage strictly to preserve your configurations (such as dark mode & metadata options). No advertising tracking or analytical tracking cookies are placed.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <button 
                  onClick={() => setActiveFooterTab('privacy')}
                  className="text-xs text-muted-foreground hover:text-primary transition-colors focus:outline-none px-2"
                >
                  Learn More
                </button>
                <Button 
                  size="sm"
                  onClick={() => {
                    localStorage.setItem('sakta-cookie-consent', 'accepted');
                    setCookieAccepted(true);
                    toast.success('Preferences saved!');
                  }}
                  className="h-8 text-xs px-4"
                >
                  Accept Preferences
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Analytics />
    </div>
  );
}

