require_relative 'spec_helper'

RSpec.describe 'Refund' do
  it 'returns the original tax' do
    require_relative '../lib/rate'
    expect(Rate.tax(300)).to eq(30)
  end

  it 'does not credit the delivery fee twice' do
    require_relative '../lib/delivery'
    expect(Delivery.refundable?(2)).to be(false)
  end
end
