import React from "react";
'use client'
import { createContext, useContext, useState } from 'react';

export const CoreContext = createContext();

export function CoreContextProvider({ children }) {
  const [activeArticle, setActiveArticle] = useState(null);
  const [articlePositions, setArticlePositions] = useState(new Map());


  return (
    <CoreContext.Provider value={{ 
      activeArticle, 
      setActiveArticle,
      articlePositions,
      setArticlePositions,
    }}>
      {children}
    </CoreContext.Provider>
  );
}

export function useCore() {
  const context = useContext(CoreContext);
  if (!context) {
    throw new Error('useCore must be used within an CoreContextProvider');
  }
  return context;
} 