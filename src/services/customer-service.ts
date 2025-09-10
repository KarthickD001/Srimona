
/**
 * @fileOverview A service for managing customer data in localStorage.
 * This service provides a clean and reusable way to interact with the 
 * 'customers' data without directly manipulating localStorage in components
 * or AI flows.
 */

interface Customer {
    id: number;
    name: string;
    mobile: string;
    address: string;
    age: number | null;
    gender: 'Male' | 'Female' | 'Other' | null;
    prescriptions: number;
}

type NewCustomer = Omit<Customer, 'id' | 'gender' | 'prescriptions'>;

const CUSTOMERS_KEY = 'customers';

/**
 * Retrieves the current list of customers from localStorage.
 * @returns {Customer[]} An array of customer objects.
 */
function getCustomers(): Customer[] {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(CUSTOMERS_KEY);
    return data ? JSON.parse(data) : [];
}

/**
 * Saves a list of customers to localStorage.
 * @param {Customer[]} customers - The array of customer objects to save.
 */
function saveCustomers(customers: Customer[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
}

/**
 * Adds a new customer to the list and saves it.
 * It ensures no duplicate customers are added based on mobile number.
 * @param {NewCustomer} customerData - The data for the new customer.
 * @throws {Error} If a customer with the same mobile number already exists.
 */
export function addCustomer(customerData: NewCustomer): Customer {
    const customers = getCustomers();
    
    const existingCustomer = customers.find(c => c.mobile === customerData.mobile);
    if (existingCustomer) {
        throw new Error(`A customer with mobile number ${customerData.mobile} already exists.`);
    }

    const newCustomer: Customer = {
        ...customerData,
        id: Date.now(),
        gender: null, // Default gender
        prescriptions: 0, // Default prescription count
    };
    
    const updatedCustomers = [...customers, newCustomer];
    saveCustomers(updatedCustomers);
    
    return newCustomer;
}
