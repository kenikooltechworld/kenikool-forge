/**
 * Header component types
 */

export interface Session {
  id: string;
  name: string;
  isActive: boolean;
}

export interface HeaderAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  title: string;
}
