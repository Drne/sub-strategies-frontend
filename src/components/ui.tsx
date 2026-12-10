import styled, { css } from 'styled-components';

type ButtonProps = { $variant?: 'primary' | 'ghost' | 'danger'; $active?: boolean };

export const Button = styled.button<ButtonProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.panelAlt};
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s, background 0.15s;

  &:hover:not(:disabled) { border-color: ${({ theme }) => theme.colors.accent}; }
  &:disabled { opacity: 0.4; cursor: not-allowed; }

  ${({ $variant, theme }) => $variant === 'primary' && css`
    background: ${theme.colors.accentDim};
    border-color: ${theme.colors.accent};
    color: #eafff9;
    font-weight: 600;
  `}
  ${({ $variant, theme }) => $variant === 'danger' && css`
    border-color: ${theme.colors.danger};
    color: ${theme.colors.danger};
    background: transparent;
  `}
  ${({ $variant }) => $variant === 'ghost' && css`
    background: transparent;
    border-color: transparent;
  `}
  ${({ $active, theme }) => $active && css`
    border-color: ${theme.colors.accent};
    background: ${theme.colors.accentDim};
  `}
`;

export const Input = styled.input`
  padding: 8px 10px;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.bg};
  min-width: 0;
  &:focus { outline: none; border-color: ${({ theme }) => theme.colors.accent}; }
`;

export const Select = styled.select`
  padding: 6px 8px;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.bg};
`;

export const Card = styled.div`
  background: ${({ theme }) => theme.colors.panel};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius};
  padding: 16px;
`;

export const Muted = styled.span`
  color: ${({ theme }) => theme.colors.muted};
`;

export const ErrorText = styled.div`
  color: ${({ theme }) => theme.colors.danger};
  font-size: 13px;
`;

export const Row = styled.div<{ $gap?: number; $wrap?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ $gap }) => $gap ?? 8}px;
  flex-wrap: ${({ $wrap }) => ($wrap ? 'wrap' : 'nowrap')};
`;

export const Stack = styled.div<{ $gap?: number }>`
  display: flex;
  flex-direction: column;
  gap: ${({ $gap }) => $gap ?? 8}px;
`;

export const Heading = styled.h2`
  margin: 0;
  font-size: 15px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.muted};
`;

export const CenteredPage = styled.div`
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`;
