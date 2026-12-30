service PaymentService {
  version 2.0.0
  name "Payment"
  receives event FraudCleared@1.0.0
}

visualizer main {
  name "View of PaymentService"
  service PaymentService
}
