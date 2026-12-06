import React from 'react';
import { AuthProvider } from './context/AuthContext.jsx';
import PreviewApp from './PreviewApp.jsx';

export default function DevEntry() {
  return <AuthProvider><PreviewApp /></AuthProvider>;
}
