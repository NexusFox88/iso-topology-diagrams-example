module Delivery
  def self.refundable?(claims)
    claims.zero?
  end
end
