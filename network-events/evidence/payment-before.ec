service PaymentService {
  version 1.0.0
  name "Payment"
  receives event OrderCreated@1.0.0
}

visualizer main {
  name "View of PaymentService"
  service PaymentService
}
