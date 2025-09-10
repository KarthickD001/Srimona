
'use server';
/**
 * @fileOverview An AI flow to extract structured data from an invoice document.
 * 
 * - extractInvoiceDetails - A function that handles the invoice extraction process.
 * - ExtractInvoiceInput - The input type for the extractInvoiceDetails function.
 * - ExtractInvoiceOutput - The return type for the extractInvoiceDetails function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExtractInvoiceInputSchema = z.object({
    document: z.string().describe("An image or PDF of an invoice, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type ExtractInvoiceInput = z.infer<typeof ExtractInvoiceInputSchema>;

const InvoiceItemSchema = z.object({
    medicineName: z.string().describe("The brand name of the medicine."),
    batchNo: z.string().describe("The batch number of the medicine."),
    expiryDate: z.string().describe("The expiry date of the medicine in YYYY-MM-DD format."),
    qty: z.number().describe("The quantity of the medicine purchased."),
    purchasePrice: z.number().describe("The purchase price per unit of the medicine, excluding tax."),
    mrp: z.number().describe("The Maximum Retail Price (MRP) per unit of the medicine."),
    gst: z.number().describe("The Goods and Services Tax (GST) percentage applied to this item."),
});

const ExtractInvoiceOutputSchema = z.object({
    supplier: z.string().optional().describe("The name of the supplier or distributor."),
    invoiceDate: z.string().optional().describe("The date of the invoice in YYYY-MM-DD format."),
    items: z.array(InvoiceItemSchema).describe("An array of all medicine items found on the invoice."),
});
export type ExtractInvoiceOutput = z.infer<typeof ExtractInvoiceOutputSchema>;

export async function extractInvoiceDetails(input: ExtractInvoiceInput): Promise<ExtractInvoiceOutput> {
    return extractInvoiceDetailsFlow(input);
}

const prompt = ai.definePrompt({
    name: 'extractInvoiceDetailsPrompt',
    input: { schema: ExtractInvoiceInputSchema },
    output: { schema: ExtractInvoiceOutputSchema },
    prompt: `You are an expert at extracting structured information from pharmacy purchase invoices.
    Analyze the provided document and extract the supplier's name, the invoice date, and a list of all medicine items.
    For each medicine, extract the brand name, batch number, expiry date, quantity, purchase price, MRP, and GST percentage.
    If a value is not clearly present for a field, omit it.
    Ensure dates are in YYYY-MM-DD format.
    Document: {{media url=document}}`,
});


const extractInvoiceDetailsFlow = ai.defineFlow(
    {
        name: 'extractInvoiceDetailsFlow',
        inputSchema: ExtractInvoiceInputSchema,
        outputSchema: ExtractInvoiceOutputSchema,
    },
    async (input) => {
        const { output } = await prompt(input);
        if (!output) {
            throw new Error('Failed to extract details from the invoice.');
        }
        return output;
    }
);
