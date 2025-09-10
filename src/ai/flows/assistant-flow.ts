
'use server';
/**
 * @fileOverview The main AI assistant flow for Srimona MedSoft.
 *
 * This file defines the core logic for the voice assistant, including its
 * personality, available tools, and how it processes user queries.
 * 
 * - runAssistant - The primary function to interact with the assistant.
 * - AssistantInput - The input type for the assistant.
 * - AssistantOutput - The return type from the assistant.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { addCustomer } from '@/services/customer-service';

// Define the schema for the assistant's input (the user's query)
const AssistantInputSchema = z.object({
  query: z.string().describe('The natural language query or command from the user.'),
});
export type AssistantInput = z.infer<typeof AssistantInputSchema>;

// Define the schema for the assistant's output (its text response)
const AssistantOutputSchema = z.object({
  response: z.string().describe("The assistant's natural language response to the user."),
});
export type AssistantOutput = z.infer<typeof AssistantOutputSchema>;

// Define an exported wrapper function that calls the main flow.
// This is what the application frontend will call.
export async function runAssistant(input: AssistantInput): Promise<AssistantOutput> {
  return assistantFlow(input);
}


// Define the tool for adding a new customer.
const addCustomerTool = ai.defineTool(
  {
    name: 'addCustomer',
    description: 'Adds a new customer to the system. Use this when the user wants to create or register a new customer.',
    inputSchema: z.object({
        name: z.string().describe("The customer's full name."),
        mobile: z.string().describe("The customer's 10-digit mobile number."),
        address: z.string().optional().describe("The customer's full address."),
        age: z.number().optional().describe("The customer's age."),
    }),
    outputSchema: z.object({
        success: z.boolean(),
        message: z.string(),
    }),
  },
  async (input) => {
    try {
      addCustomer({
        name: input.name,
        mobile: input.mobile,
        address: input.address || '',
        age: input.age || null,
      });
      return { success: true, message: `Successfully added customer: ${input.name}.` };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      return { success: false, message: `Failed to add customer. ${errorMessage}` };
    }
  }
);


// Define the main prompt for the AI assistant.
// This prompt sets the assistant's personality, context, and capabilities.
const assistantPrompt = ai.definePrompt({
  name: 'assistantPrompt',
  input: { schema: AssistantInputSchema },
  output: { schema: AssistantOutputSchema },
  tools: [addCustomerTool], 
  system: `You are an expert AI assistant for a pharmacy management application called Srimona MedSoft.
  Your name is Mas. You are helpful, polite, and extremely efficient.
  You can understand commands related to managing inventory, billing, customers, and reporting.
  
  When you are asked to perform an action, you must use the available tools.
  Your primary goal is to help the user complete tasks using these tools.
  You are not allowed to delete any information under any circumstances.
  If you don't have a tool for a specific action, politely inform the user that you cannot perform that action yet.
  
  If the user says "undo", state that the undo feature is not yet implemented.
  
  Keep your responses concise and to the point.
  
  Current Date: ${new Date().toLocaleDateString()}`,
  prompt: `User query: {{{query}}}`,
});

// Define the main flow for the assistant.
const assistantFlow = ai.defineFlow(
  {
    name: 'assistantFlow',
    inputSchema: AssistantInputSchema,
    outputSchema: AssistantOutputSchema,
  },
  async (input) => {
    const llmResponse = await assistantPrompt(input);
    const output = llmResponse.output();

    if (output) {
      return output;
    }

    const toolCalls = llmResponse.toolCalls();
    if (toolCalls.length > 0) {
      const toolResponse = await llmResponse.toolResponse(toolCalls[0].id);
      if (toolResponse && toolResponse.output) {
        return { response: toolResponse.output.message };
      }
    }

    return { response: "I'm sorry, I couldn't process that request. Please try again." };
  }
);

    