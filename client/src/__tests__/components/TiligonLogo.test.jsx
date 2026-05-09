import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import TiligonLogo from '../../components/TiligonLogo';

describe('TiligonLogo Component', () => {
  it('should render without crashing', () => {
    const { container } = render(<TiligonLogo />);
    expect(container).toBeInTheDocument();
  });

  it('should render with custom size', () => {
    const { container } = render(<TiligonLogo size={64} />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('width', '64');
    expect(img).toHaveAttribute('height', '64');
  });

  it('should apply custom className to wrapper', () => {
    const { container } = render(<TiligonLogo className="custom-class" />);
    const wrapper = container.querySelector('div');
    expect(wrapper).toHaveClass('custom-class');
  });

  it('should have alt text', () => {
    render(<TiligonLogo />);
    const img = screen.getByAltText('Tiligon Logo');
    expect(img).toBeInTheDocument();
  });
});
