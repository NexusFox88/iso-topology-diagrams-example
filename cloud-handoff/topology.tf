# Inventory excerpt for diagram practice. No provider, credentials or resources.
locals {
  alb = {
    orders  = "/orders/*"
    reports = "/reports/*"
  }
  ecs_services = ["orders", "reports"]
  rds = {
    primary = { role = "writer" }
    replica = { role = "read-only", replicate_from = "primary" }
  }
}
