export interface OrderItem {
  id: string;
  designation: string;
  unit: string;
  quantity: number | "";
  observation: string;
}

export interface PurchaseOrder {
  orderNumber: string;
  date: string;
  supplier: string;
  internalRef: string;
  observations: string;
  items: OrderItem[];
}

export type Supplier = "IPA" | "RAYANOX" | "IMC" | "SAIDAL" | "BIOPHARM" | "Autre";
