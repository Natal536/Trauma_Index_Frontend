import type React from 'react';
import Navbar from './components/Navbar';
import Drawer from './components/Drawer';

interface Props {
  children: React.JSX.Element;
}

const Layout = ({ children }: Props) => {
  return (
    <div dir='rtl'>
      <Navbar />
      <Drawer />
      <div>{children}</div>
    </div>
  );
};

export default Layout;
