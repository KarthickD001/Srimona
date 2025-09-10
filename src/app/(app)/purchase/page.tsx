
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { PlusCircle, Trash2, Search, Package, Upload, File as FileIcon, Loader2 } from 'lucide-react';
import React, { useState, useMemo, useCallback, useEffect, memo, useRef } from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { extractInvoiceDetails } from '@/ai/flows/extract-invoice-details';

interface PurchaseItem {
  id: number;
  medicineName: string;
  batchNo: string;
  expiryDate: string;
  qty: number;
  purchasePrice: number;
  mrp: number;
  gst: number;
}

interface Medicine {
    id: number;
    brandName: string;
    genericName: string;
    strength: string;
    form: string;
    hsn: string;
    stock: number;
    mrp: number;
    expiryDate: string;
    batchNo: string;
    gst: number;
}

const initialPurchaseItem: PurchaseItem = {
    id: Date.now(),
    medicineName: '',
    batchNo: '',
    expiryDate: '',
    qty: 1,
    purchasePrice: 0,
    mrp: 0,
    gst: 12,
};

const PurchaseTableRow = memo(function PurchaseTableRow({ item, index, onUpdate, onRemove, availableMedicines, isLastRow, onMaybeAddNewRow }: any) {
    const [rowItem, setRowItem] = useState(item);
    const [medicineSearch, setMedicineSearch] = useState('');
    const [isMedicinePopoverOpen, setIsMedicinePopoverOpen] = useState(false);

    useEffect(() => {
        setRowItem(item);
        setMedicineSearch(item.medicineName);
    }, [item]);
    
    const filteredMedicines = useMemo(() => {
        if (!medicineSearch) return [];
        return availableMedicines.filter((med: Medicine) =>
            med.brandName.toLowerCase().includes(medicineSearch.toLowerCase()) ||
            med.genericName.toLowerCase().includes(medicineSearch.toLowerCase())
        );
    }, [medicineSearch, availableMedicines]);

    const handleSelectMedicine = (medicine: Medicine) => {
        const updatedItem = {
            ...rowItem,
            medicineName: medicine.brandName,
            mrp: medicine.mrp,
            gst: medicine.gst,
        };
        setRowItem(updatedItem);
        onUpdate(item.id, updatedItem);
        setMedicineSearch(medicine.brandName);
        setIsMedicinePopoverOpen(false);
    };

    const handleLocalChange = (field: keyof PurchaseItem, value: any) => {
        const updatedItem = { ...rowItem, [field]: value };
        setRowItem(updatedItem);
        if (field === 'medicineName') {
            setMedicineSearch(value);
            if(value) setIsMedicinePopoverOpen(true);
        }
        if (isLastRow && (updatedItem.medicineName || updatedItem.mrp > 0)) {
            onMaybeAddNewRow();
        }
    };
    
    const handleBlur = () => {
        onUpdate(rowItem.id, rowItem);
    }

    return (
        <TableRow>
            <TableCell>{index + 1}</TableCell>
            <TableCell>
                <Popover open={isMedicinePopoverOpen} onOpenChange={setIsMedicinePopoverOpen}>
                  <PopoverTrigger asChild>
                     <Input
                        type="text"
                        placeholder="Search Medicine..."
                        className="h-8"
                        value={medicineSearch}
                        onChange={(e) => handleLocalChange('medicineName', e.target.value)}
                        onBlur={handleBlur}
                    />
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      {filteredMedicines.length > 0 ? (
                           filteredMedicines.map((med: Medicine) => (
                             <div key={med.id} className="p-2 hover:bg-muted cursor-pointer" onClick={() => handleSelectMedicine(med)}>
                               <p>{med.brandName}</p>
                               <p className="text-xs text-muted-foreground">{med.genericName}</p>
                             </div>
                           ))
                        ) : (
                           <div className="p-2 text-center text-sm">No results. Type to add a new medicine.</div>
                        )}
                  </PopoverContent>
                </Popover>
            </TableCell>
            <TableCell>
                <Input type="text" placeholder="Batch No." className="h-8" value={rowItem.batchNo} onChange={e => handleLocalChange('batchNo', e.target.value)} onBlur={handleBlur} />
            </TableCell>
            <TableCell>
                <Input type="date" className="h-8" value={rowItem.expiryDate} onChange={e => handleLocalChange('expiryDate', e.target.value)} onBlur={handleBlur} />
            </TableCell>
            <TableCell>
                <Input type="number" className="h-8 w-20" value={rowItem.qty} onChange={e => handleLocalChange('qty', parseInt(e.target.value) || 1)} onBlur={handleBlur} />
            </TableCell>
            <TableCell>
                <Input type="number" placeholder="0.00" className="h-8 w-24" value={rowItem.purchasePrice || ''} onChange={e => handleLocalChange('purchasePrice', parseFloat(e.target.value) || 0)} onBlur={handleBlur} />
            </TableCell>
            <TableCell>
                <Input type="number" placeholder="0.00" className="h-8 w-24" value={rowItem.mrp || ''} onChange={e => handleLocalChange('mrp', parseFloat(e.target.value) || 0)} onBlur={handleBlur} />
            </TableCell>
             <TableCell>
                <Input type="number" className="h-8 w-16" value={rowItem.gst} onChange={e => handleLocalChange('gst', parseFloat(e.target.value) || 0)} onBlur={handleBlur} />
            </TableCell>
            <TableCell>
                <Button variant="ghost" size="icon" onClick={() => onRemove(item.id)}>
                    <Trash2 className="w-4 h-4" />
                </Button>
            </TableCell>
        </TableRow>
    );
});


function PurchasePage() {
    const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([initialPurchaseItem]);
    const [medicines, setMedicines] = useLocalStorage<Medicine[]>('medicines', []);
    const [recentPurchases, setRecentPurchases] = useLocalStorage<any[]>('recentPurchases', []);
    const [supplier, setSupplier] = useState('');
    const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
    const { toast } = useToast();
    const [isDragging, setIsDragging] = useState(false);
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const addNewItem = useCallback(() => {
        setPurchaseItems(prev => [...prev, { ...initialPurchaseItem, id: Date.now() }]);
    }, []);

    const maybeAddNewItem = useCallback(() => {
        setPurchaseItems(prev => {
            const lastItem = prev[prev.length - 1];
            if (prev.length > 0 && lastItem && (lastItem.medicineName || lastItem.mrp > 0)) {
               return [...prev, { ...initialPurchaseItem, id: Date.now() }];
            }
            return prev;
        });
    }, []);

    const removeItem = useCallback((id: number) => {
        setPurchaseItems(prev => {
            if (prev.length > 1) return prev.filter(item => item.id !== id);
            return [{ ...initialPurchaseItem, id: Date.now() }];
        });
    }, []);

    const handleItemUpdate = useCallback((id: number, updatedItem: PurchaseItem) => {
        setPurchaseItems(prev => prev.map(item => item.id === id ? updatedItem : item));
    }, []);

    const handleSavePurchase = useCallback(() => {
        const validItems = purchaseItems.filter(item => item.medicineName && item.mrp > 0 && item.qty > 0 && item.batchNo && item.expiryDate);

        if (validItems.length === 0) {
            toast({ variant: "destructive", title: "Error", description: "Please add at least one valid medicine to the purchase." });
            return;
        }

        const updatedMedicines = [...medicines];

        validItems.forEach(item => {
            const existingMedIndex = updatedMedicines.findIndex(med => med.brandName.toLowerCase() === item.medicineName.toLowerCase() && med.batchNo === item.batchNo);
            
            if (existingMedIndex !== -1) {
                // Update stock of existing medicine batch
                updatedMedicines[existingMedIndex].stock += item.qty;
            } else {
                // Add as new medicine or new batch
                const existingBrand = updatedMedicines.find(med => med.brandName.toLowerCase() === item.medicineName.toLowerCase());
                const newMedicineEntry: Medicine = {
                    id: Date.now() + Math.random(),
                    brandName: item.medicineName,
                    genericName: existingBrand?.genericName || '', // Attempt to carry over generic name
                    strength: existingBrand?.strength || '',
                    form: existingBrand?.form || '',
                    hsn: existingBrand?.hsn || '',
                    stock: item.qty,
                    mrp: item.mrp,
                    expiryDate: item.expiryDate,
                    batchNo: item.batchNo,
                    gst: item.gst,
                };
                updatedMedicines.push(newMedicineEntry);
            }
        });

        setMedicines(updatedMedicines);

        const newPurchase = {
            id: Date.now(),
            supplier,
            invoiceDate,
            items: validItems,
            total: validItems.reduce((acc, item) => acc + item.purchasePrice * item.qty, 0),
            invoiceFileName: uploadedFile?.name,
        };

        setRecentPurchases(prev => [newPurchase, ...prev]);

        toast({ title: "Purchase Saved", description: "The purchase has been recorded and inventory updated." });

        // Reset form
        setPurchaseItems([{ ...initialPurchaseItem, id: Date.now() }]);
        setSupplier('');
        setUploadedFile(null);
    }, [purchaseItems, medicines, setMedicines, supplier, invoiceDate, uploadedFile, setRecentPurchases, toast]);
    
    const totalAmount = useMemo(() => {
        return purchaseItems.reduce((acc, item) => {
            const itemTotal = item.purchasePrice * item.qty;
            const gstAmount = itemTotal * (item.gst / 100);
            return acc + itemTotal + gstAmount;
        }, 0);
    }, [purchaseItems]);

    const handleFileChange = useCallback(async (file: File) => {
        if (!file) return;

        if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
            toast({
                variant: 'destructive',
                title: 'Invalid File Type',
                description: 'Please upload an image or PDF file.',
            });
            return;
        }

        setUploadedFile(file);
        setIsProcessing(true);
        toast({ title: 'Processing Invoice', description: 'The AI is extracting details from the invoice. This may take a moment...' });
        
        try {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = async () => {
                const dataUri = reader.result as string;
                const result = await extractInvoiceDetails({ document: dataUri });

                if (result.supplier) setSupplier(result.supplier);
                if (result.invoiceDate) setInvoiceDate(result.invoiceDate);

                if (result.items && result.items.length > 0) {
                    const newItems = result.items.map(item => ({
                        id: Date.now() + Math.random(),
                        medicineName: item.medicineName,
                        batchNo: item.batchNo,
                        expiryDate: item.expiryDate,
                        qty: item.qty,
                        purchasePrice: item.purchasePrice,
                        mrp: item.mrp,
                        gst: item.gst
                    }));
                    setPurchaseItems(newItems);
                } else {
                    setPurchaseItems([{ ...initialPurchaseItem, id: Date.now() }]);
                }

                toast({ title: 'Extraction Complete', description: 'Invoice details have been populated. Please review and save.' });
            };
            reader.onerror = (error) => {
                throw new Error('Could not read the file.');
            };

        } catch (error) {
            console.error('Error processing invoice:', error);
            toast({ variant: 'destructive', title: 'Extraction Failed', description: 'Could not extract details from the invoice. Please enter them manually.' });
        } finally {
            setIsProcessing(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }, [toast]);


    const handleFileSelect = useCallback((files: FileList | null) => {
        if (files && files[0]) {
            handleFileChange(files[0]);
        }
    }, [handleFileChange]);
    
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };
    
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        handleFileSelect(e.dataTransfer.files);
    }, [handleFileSelect]);


    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>New Purchase</CardTitle>
                    <CardDescription>Record a new medicine purchase and update your inventory. Upload an invoice to autofill details.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="supplier">Supplier Name</Label>
                                <Input id="supplier" placeholder="e.g. Pharma Distributors Inc." value={supplier} onChange={e => setSupplier(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="invoiceDate">Invoice Date</Label>
                                <Input id="invoiceDate" type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="invoice-upload">Upload Invoice (Image or PDF)</Label>
                            <div 
                                className={cn(
                                    "relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/75 transition-colors",
                                    isDragging && "border-primary bg-primary/10",
                                    isProcessing && "cursor-wait"
                                )}
                                onDragEnter={handleDragEnter}
                                onDragLeave={handleDragLeave}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onClick={() => !isProcessing && fileInputRef.current?.click()}
                            >
                                <input 
                                    ref={fileInputRef} 
                                    type="file" 
                                    id="invoice-upload" 
                                    className="hidden" 
                                    accept="image/*,application/pdf"
                                    onChange={(e) => handleFileSelect(e.target.files)}
                                    disabled={isProcessing}
                                />
                                {isProcessing ? (
                                    <div className="text-center p-4">
                                        <Loader2 className="mx-auto h-8 w-8 text-primary animate-spin" />
                                        <p className="mt-2 text-sm font-semibold">Analyzing Invoice...</p>
                                        <p className="text-xs text-muted-foreground">This may take a moment.</p>
                                    </div>
                                ) : uploadedFile ? (
                                    <div className="text-center p-4">
                                        <FileIcon className="mx-auto h-8 w-8 text-primary" />
                                        <p className="mt-2 text-sm font-semibold">{uploadedFile.name}</p>
                                        <p className="text-xs text-muted-foreground">{Math.round(uploadedFile.size / 1024)} KB</p>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="mt-1 text-destructive hover:text-destructive"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setUploadedFile(null);
                                                if(fileInputRef.current) fileInputRef.current.value = "";
                                            }}
                                        >
                                            Remove
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="text-center">
                                        <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                                        <p className="mt-2 text-sm text-muted-foreground">
                                            <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                                        </p>
                                        <p className="text-xs text-muted-foreground">PDF, PNG, or JPG</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                    <Separator />
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-8">#</TableHead>
                                    <TableHead>Medicine</TableHead>
                                    <TableHead>Batch No.</TableHead>
                                    <TableHead>Expiry</TableHead>
                                    <TableHead>Qty</TableHead>
                                    <TableHead>Price (₹)</TableHead>
                                    <TableHead>MRP (₹)</TableHead>
                                    <TableHead>GST (%)</TableHead>
                                    <TableHead>Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {purchaseItems.map((item, index) => (
                                    <PurchaseTableRow
                                        key={item.id}
                                        item={item}
                                        index={index}
                                        onUpdate={handleItemUpdate}
                                        onRemove={removeItem}
                                        availableMedicines={medicines}
                                        isLastRow={index === purchaseItems.length - 1}
                                        onMaybeAddNewRow={maybeAddNewItem}
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="flex justify-between items-center">
                        <Button onClick={addNewItem} variant="outline" size="sm">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add Row
                        </Button>
                        <div className="text-right">
                            <p className="text-muted-foreground">Total Amount</p>
                            <p className="text-2xl font-bold">₹{totalAmount.toFixed(2)}</p>
                        </div>
                    </div>
                    <Separator />
                     <div className="flex justify-end">
                        <Button onClick={handleSavePurchase}>Save Purchase</Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Purchases</CardTitle>
                    <CardDescription>A log of your most recent medicine purchases.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Supplier</TableHead>
                                <TableHead>Items</TableHead>
                                <TableHead>Total (₹)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentPurchases.slice(0, 10).map(purchase => (
                                <TableRow key={purchase.id}>
                                    <TableCell>{new Date(purchase.invoiceDate).toLocaleDateString('en-GB')}</TableCell>
                                    <TableCell>{purchase.supplier || 'N/A'}</TableCell>
                                    <TableCell>{purchase.items.length}</TableCell>
                                    <TableCell>{purchase.total.toFixed(2)}</TableCell>
                                </TableRow>
                            ))}
                             {recentPurchases.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No recent purchases found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

export default memo(PurchasePage);

    