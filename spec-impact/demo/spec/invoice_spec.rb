require_relative 'spec_helper'

RSpec.describe 'Invoice' do
  it 'computes tax' do
    require_relative '../lib/rate'
    expect(Rate.tax(500)).to eq(50)
  end
  it 'returns no tax for an empty invoice' do
    require_relative '../lib/rate'
    expect(Rate.tax(0)).to eq(0)
  end
end
