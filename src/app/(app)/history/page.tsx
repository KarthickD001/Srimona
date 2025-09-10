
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Eye, FileText, Download } from 'lucide-react';
import React, { useState, useMemo, useEffect, useCallback, useContext } from 'react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { SettingsContext } from '@/context/settings-context';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import JSZip from 'jszip';


interface BillItem {
  id: number;
  name: string;
  batch: string;
  expiry: string;
  qty: number;
  mrp: number;
  discount: number;
  gst: number;
}

interface RecentSale {
  invoiceId: string;
  customer: string;
  date: string;
  total: number;
  status: 'Completed' | 'Pending' | 'Draft';
  items: BillItem[];
}

const calculateItemTotal = (item: BillItem) => {
    const discountedPrice = item.mrp * (1 - item.discount / 100);
    const gstAmount = discountedPrice * (item.gst / 100);
    const total = discountedPrice + gstAmount;
    return total * item.qty;
};

export default function HistoryPage() {
  const [recentSales] = useLocalStorage<RecentSale[]>('recentSales', []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSale, setSelectedSale] = useState<RecentSale | null>(null);
  const { settings } = useContext(SettingsContext);
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [downloadFormat, setDownloadFormat] = useState<'pdf' | 'csv'>('pdf');
  const { toast } = useToast();

  const generatePdfBlob = useCallback((sale: RecentSale) => {
    const doc = new jsPDF();
    
    if (settings.logo) {
        doc.addImage(settings.logo, 'PNG', 14, 15, 40, 20);
    }

    doc.setFontSize(18);
    doc.text(settings.storeName || 'Srimona MedSoft', settings.logo ? 60 : 14, 22);
    doc.setFontSize(11);
    doc.text(settings.address || '123 Pharmacy Lane, Health City, 500018', settings.logo ? 60 : 14, 30);
    
    let contactLineY = 35;
    let contactLine = '';
    if(settings.showPhoneOnInvoice && settings.phone) contactLine += `Phone: ${settings.phone}`;
    if(settings.showEmailOnInvoice && settings.email) {
        if(contactLine) contactLine += ' | ';
        contactLine += `Email: ${settings.email}`;
    }
    if(contactLine) doc.text(contactLine, 14, contactLineY);
    
    let gstinLineY = contactLine ? contactLineY + 5 : contactLineY;
    if(settings.showGstinOnInvoice && settings.gstin) doc.text(`GSTIN: ${settings.gstin}`, 14, gstinLineY);

    let detailsY = gstinLineY + 10;
    doc.setFontSize(12);
    doc.text(`Invoice #: ${sale.invoiceId}`, 14, detailsY);
    doc.text(`Date: ${sale.date}`, 150, detailsY);

    let customerY = detailsY + 10;
    doc.text('Bill To:', 14, customerY);
    customerY += 5;
    doc.text(`Name: ${sale.customer}`, 14, customerY);

    const tableColumn = ["S.No", "Product", "Batch", "Expiry", "Qty", "MRP", "Disc (%)", "Net Amt"];
    const tableRows: any[] = [];

    const subtotal = sale.items.reduce((acc, item) => acc + (item.mrp * item.qty), 0);
    const totalDiscount = sale.items.reduce((acc, item) => acc + (item.mrp * item.qty * (item.discount / 100)), 0);
    const totalGst = sale.items.reduce((acc, item) => {
      const discountedPrice = item.mrp * (1 - item.discount / 100);
      return acc + (discountedPrice * (item.gst / 100) * item.qty);
    }, 0);


    sale.items.forEach((item, index) => {
        const itemData = [
            index + 1,
            item.name,
            item.batch,
            item.expiry,
            item.qty,
            item.mrp.toFixed(2),
            item.discount.toFixed(2),
            calculateItemTotal(item).toFixed(2)
        ];
        tableRows.push(itemData);
    });

    (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: customerY + 5,
    });
    
    const finalY = (doc as any).lastAutoTable.finalY;

    doc.setFontSize(11);
    doc.text(`Subtotal:`, 150, finalY + 10);
    doc.text(`₹${subtotal.toFixed(2)}`, 180, finalY + 10);
    doc.text(`Discount:`, 150, finalY + 15);
    doc.text(`- ₹${totalDiscount.toFixed(2)}`, 180, finalY + 15);
    doc.text(`GST:`, 150, finalY + 20);
    doc.text(`+ ₹${totalGst.toFixed(2)}`, 180, finalY + 20);
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total:`, 150, finalY + 30);
    doc.text(`₹${sale.total.toFixed(2)}`, 180, finalY + 30);
    doc.setFont('helvetica', 'normal');

    doc.setFontSize(9);
    let footerY = finalY + 45;
    if(settings.invoiceFooterNote) {
        doc.text(settings.invoiceFooterNote, 14, footerY);
    }
    doc.text("Pharmacist Signature:", 150, footerY);
    
    return doc.output('blob');
  }, [settings]);
  
  const filteredSales = useMemo(() => {
    const lowercasedQuery = searchQuery.toLowerCase();
    
    if (!lowercasedQuery) return [...recentSales].reverse();

    return [...recentSales].filter(sale => {
      const customerMatch = sale.customer.toLowerCase().includes(lowercasedQuery);
      const invoiceIdMatch = sale.invoiceId.toLowerCase().includes(lowercasedQuery);
      const itemMatch = sale.items.some(item => item.name.toLowerCase().includes(lowercasedQuery));
      return customerMatch || invoiceIdMatch || itemMatch;
    }).reverse();
  }, [searchQuery, recentSales]);

  const handlePrintInvoice = useCallback((sale: RecentSale) => {
    const pdfBlob = generatePdfBlob(sale);
    const pdfUrl = URL.createObjectURL(pdfBlob);
    window.open(pdfUrl, '_blank');
  }, [generatePdfBlob]);

  const toggleSelectAll = useCallback((checked: boolean) => {
    if (checked) {
        setSelectedInvoices(filteredSales.map(sale => sale.invoiceId));
    } else {
        setSelectedInvoices([]);
    }
  }, [filteredSales]);

  const toggleSelectInvoice = useCallback((invoiceId: string, checked: boolean) => {
    if (checked) {
        setSelectedInvoices(prev => [...prev, invoiceId]);
    } else {
        setSelectedInvoices(prev => prev.filter(id => id !== invoiceId));
    }
  }, []);
  
  const generateCsvContent = (sales: RecentSale[]) => {
    const headers = [
      'Invoice ID', 'Customer', 'Date', 'Invoice Total',
      'Item Name', 'Item Batch', 'Item Expiry', 'Item Qty',
      'Item MRP', 'Item Discount (%)', 'Item GST (%)', 'Item Net Amount'
    ];
    
    let csvContent = headers.join(',') + '\n';
    
    sales.forEach(sale => {
      sale.items.forEach(item => {
        const row = [
          `"${sale.invoiceId}"`,
          `"${sale.customer}"`,
          `"${sale.date}"`,
          `"${sale.total.toFixed(2)}"`,
          `"${item.name}"`,
          `"${item.batch}"`,
          `"${item.expiry}"`,
          `"${item.qty}"`,
          `"${item.mrp.toFixed(2)}"`,
          `"${item.discount.toFixed(2)}"`,
          `"${item.gst.toFixed(2)}"`,
          `"${calculateItemTotal(item).toFixed(2)}"`,
        ];
        csvContent += row.join(',') + '\n';
      });
    });
    
    return csvContent;
  };

  const handleBulkDownload = useCallback(async () => {
    if (selectedInvoices.length === 0) {
        toast({
            variant: 'destructive',
            title: "No Invoices Selected",
            description: "Please select at least one invoice to download.",
        });
        return;
    }

    toast({
        title: "Preparing Download",
        description: `Generating ${selectedInvoices.length} invoices as ${downloadFormat.toUpperCase()}...`,
    });

    try {
        const zip = new JSZip();
        const selectedSales = recentSales.filter(sale => selectedInvoices.includes(sale.invoiceId));

        if (downloadFormat === 'pdf') {
            for (const sale of selectedSales) {
                const pdfBlob = generatePdfBlob(sale);
                zip.file(`${sale.invoiceId}.pdf`, pdfBlob);
            }
        } else if (downloadFormat === 'csv') {
            const csvContent = generateCsvContent(selectedSales);
            zip.file(`sales_export_${new Date().toISOString().split('T')[0]}.csv`, csvContent);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(zipBlob);
        link.download = `invoices-${downloadFormat}-${new Date().toISOString().split('T')[0]}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({
            title: "Download Started",
            description: `Your ${downloadFormat.toUpperCase()} files have been zipped and are downloading.`,
        });
    } catch (error) {
        console.error("Failed to generate zip file:", error);
        toast({
            variant: 'destructive',
            title: "Download Failed",
            description: "An error occurred while preparing your download.",
        });
    }
  }, [selectedInvoices, toast, recentSales, generatePdfBlob, downloadFormat]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <CardTitle>Sales History</CardTitle>
            <CardDescription>
              Browse and search all past transactions.
            </CardDescription>
          </div>
          <div className="flex w-full md:w-auto items-center gap-2">
            <div className="relative w-full md:w-auto flex-grow">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search by Invoice ID, Customer, or Medicine..."
                  className="pl-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
            <Select value={downloadFormat} onValueChange={(value: 'pdf' | 'csv') => setDownloadFormat(value)}>
                <SelectTrigger className="w-[100px]">
                    <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                </SelectContent>
            </Select>
            <Button onClick={handleBulkDownload} disabled={selectedInvoices.length === 0}>
                <Download className="mr-2 h-4 w-4" />
                Download ({selectedInvoices.length})
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox 
                    checked={filteredSales.length > 0 && selectedInvoices.length === filteredSales.length}
                    onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                    aria-label="Select all"
                />
              </TableHead>
              <TableHead>Invoice ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Total Amount</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredSales.length > 0 ? (
              filteredSales.map((sale) => (
                <TableRow key={sale.invoiceId}>
                  <TableCell>
                      <Checkbox
                        checked={selectedInvoices.includes(sale.invoiceId)}
                        onCheckedChange={(checked) => toggleSelectInvoice(sale.invoiceId, !!checked)}
                        aria-label={`Select invoice ${sale.invoiceId}`}
                      />
                  </TableCell>
                  <TableCell className="font-medium">{sale.invoiceId}</TableCell>
                  <TableCell>{sale.customer}</TableCell>
                  <TableCell>{sale.date}</TableCell>
                  <TableCell>₹{sale.total.toFixed(2)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                       <Button variant="outline" size="sm" onClick={() => setSelectedSale(sale)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handlePrintInvoice(sale)}>
                        <FileText className="mr-2 h-4 w-4" />
                        Print
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  {searchQuery ? 'No results found.' : 'No sales history available.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={!!selectedSale} onOpenChange={(isOpen) => !isOpen && setSelectedSale(null)}>
        <DialogContent className="sm:max-w-2xl">
          {selectedSale && (
            <>
              <DialogHeader>
                <DialogTitle>Invoice Details</DialogTitle>
                <DialogDescription>
                  Viewing invoice <span className="font-medium">{selectedSale.invoiceId}</span> for <span className="font-medium">{selectedSale.customer}</span>.
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4">
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Product</TableHead>
                            <TableHead>Batch</TableHead>
                            <TableHead>Qty</TableHead>
                            <TableHead>MRP</TableHead>
                            <TableHead>Discount</TableHead>
                            <TableHead>Net Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {selectedSale.items.map((item, index) => (
                            <TableRow key={item.id + '-' + index}>
                                <TableCell>{item.name || ''}</TableCell>
                                <TableCell>{item.batch}</TableCell>
                                <TableCell>{item.qty}</TableCell>
                                <TableCell>₹{item.mrp.toFixed(2)}</TableCell>
                                <TableCell>{item.discount}%</TableCell>
                                <TableCell>₹{calculateItemTotal(item).toFixed(2)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                 </Table>
                 <div className="flex justify-end mt-4">
                    <p className="text-lg font-bold">Total: ₹{selectedSale.total.toFixed(2)}</p>
                 </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
