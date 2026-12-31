import { writePort } from "guardrayl";

export const Notifier = writePort<{
  tellStaff(text: string): Promise<void>;
  tellCustomer(customerId: string, text: string): Promise<void>;
}>("Notifier");
