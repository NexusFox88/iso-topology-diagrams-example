import sdk from "@eventcatalog/sdk";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
for (const rev of ["before", "after"]) {
  const dir = resolve("catalog", rev);
  await mkdir(dir, { recursive: true });
  const api = sdk(dir),
    gated = rev === "after";
  const ref = (id) => ({ id, version: "1.0.0" });
  for (const [id, name] of [
    ["OrderCreated", "Order created"],
    ...(gated ? [["FraudCleared", "Fraud cleared"]] : []),
  ]) {
    await api.writeEvent(
      { ...ref(id), name, markdown: "An order lifecycle event." },
      { override: true },
    );
  }
  const services = [
    ["OrderService", "Orders", [], ["OrderCreated"]],
    ["InventoryService", "Inventory", ["OrderCreated"]],
    ["NotifyService", "Notify", ["OrderCreated"]],
    ["PaymentService", "Payment", [gated ? "FraudCleared" : "OrderCreated"]],
  ];
  if (gated)
    services.push([
      "FraudService",
      "Fraud check",
      ["OrderCreated"],
      ["FraudCleared"],
    ]);
  for (const [id, name, receives, sends = []] of services) {
    await api.writeService(
      {
        id,
        name,
        version: id === "PaymentService" && gated ? "2.0.0" : "1.0.0",
        sends: sends.map(ref),
        receives: receives.map(ref),
        markdown: "Order workflow example.",
      },
      { override: true },
    );
  }
}
