import type React from 'react';
import Navbar from './components/Navbar';

interface Props {
  children: React.JSX.Element;
}

const Layout = ({ children }: Props) => {
  return (
    <div dir='rtl'>
      <Navbar />
      <div>{children}</div>
    </div>
  );
};

export default Layout;
