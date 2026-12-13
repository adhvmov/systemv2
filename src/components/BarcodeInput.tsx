import { useState } from 'react';
import { Camera, Scan } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

interface BarcodeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
}

export const BarcodeInput = ({ value, onChange, label = "Barcode", placeholder = "Scan or enter barcode" }: BarcodeInputProps) => {
  const [isScanning, setIsScanning] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertTitle, setAlertTitle] = useState('');

  const showError = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setShowAlert(true);
  };

  const handleScanBarcode = async () => {
    try {
      setIsScanning(true);
      
      // Check if the browser supports the BarcodeDetector API
      if ('BarcodeDetector' in window) {
        const barcodeDetector = new (window as any).BarcodeDetector();
        
        // Request camera access
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        
        // Create video element for scanning
        const video = document.createElement('video');
        video.srcObject = stream;
        video.play();
        
        // Create a simple overlay for scanning feedback
        const overlay = document.createElement('div');
        overlay.style.cssText = `
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0,0,0,0.8);
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
        `;
        
        const videoContainer = document.createElement('div');
        videoContainer.style.cssText = `
          width: 300px;
          height: 200px;
          border: 2px solid white;
          border-radius: 10px;
          overflow: hidden;
        `;
        
        video.style.cssText = `
          width: 100%;
          height: 100%;
          object-fit: cover;
        `;
        
        const instructions = document.createElement('p');
        instructions.textContent = 'Point camera at barcode. Tap to cancel.';
        instructions.style.cssText = 'margin-top: 20px; text-align: center;';
        
        videoContainer.appendChild(video);
        overlay.appendChild(videoContainer);
        overlay.appendChild(instructions);
        document.body.appendChild(overlay);
        
        // Close on click
        overlay.onclick = () => {
          stream.getTracks().forEach(track => track.stop());
          document.body.removeChild(overlay);
          setIsScanning(false);
        };
        
        // Scan for barcodes
        const scanInterval = setInterval(async () => {
          try {
            const barcodes = await barcodeDetector.detect(video);
            if (barcodes.length > 0) {
              const barcode = barcodes[0].rawValue;
              onChange(barcode);
              clearInterval(scanInterval);
              stream.getTracks().forEach(track => track.stop());
              document.body.removeChild(overlay);
              setIsScanning(false);
            }
          } catch (error) {
            console.error('Barcode detection error:', error);
          }
        }, 500);
        
      } else {
        // Fallback: generate a random barcode for demo purposes
        const randomBarcode = Math.floor(Math.random() * 1000000000000).toString();
        onChange(randomBarcode);
        showError(
          'Camera Not Supported',
          `Camera scanning is not supported in your browser. Generated demo barcode: ${randomBarcode}`
        );
      }
    } catch (error) {
      console.error('Camera access error:', error);
      showError('Camera Error', 'Camera access denied or not available');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <>
      <div className="space-y-3">
        <Label className="text-slate-700 dark:text-slate-300 font-semibold text-lg flex items-center gap-2">
          <Scan className="w-4 h-4" />
          {label}
        </Label>
        <div className="flex gap-3">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 h-14 border-0 bg-slate-100/60 dark:bg-slate-700/60 rounded-2xl text-lg shadow-inner focus:ring-2 focus:ring-blue-500/30"
          />
          <Button
            type="button"
            onClick={handleScanBarcode}
            disabled={isScanning}
            className="h-14 px-6 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-2xl shadow-xl transition-all duration-300"
          >
            <Camera className="w-5 h-5" />
            {isScanning ? 'Scanning...' : 'Scan'}
          </Button>
        </div>
      </div>

      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertTitle}</AlertDialogTitle>
            <AlertDialogDescription>{alertMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowAlert(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
