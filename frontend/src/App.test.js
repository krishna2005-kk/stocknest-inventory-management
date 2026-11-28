import { render, screen } from '@testing-library/react';
jest.mock('axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));
import App from './App';

test('renders the StockNest public home page', () => {
  render(<App />);
  expect(screen.getByText(/Revolutionize Your Stock Management/i)).toBeInTheDocument();
});
