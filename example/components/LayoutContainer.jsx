import React from "react";
import ActionIndicator from "../../src/native/articles/components/ActionIndicator";
import { CoreContextProvider } from "../../src/native/articles/contexts/CoreContext";

export default function LayoutContainer({ title, children, indicatorType }) {
  const indicators = Array.isArray(indicatorType)
    ? indicatorType
    : [indicatorType];

  return (
    <CoreContextProvider>
      <div className="bg-white rounded-lg p-6 shadow-sm h-full relative">
        <div className="flex justify-between items-center mb-4">
          {title && <h2 className="text-xl font-semibold">{title}</h2>}
          <div className="flex gap-2">
            {indicators.map(
              (type, index) =>
                type && <ActionIndicator key={`${type}-${index}`} type={type} />
            )}
          </div>
        </div>
        <div className="relative h-[calc(100%-3rem)] bg-gray-50 rounded-lg overflow-hidden">
          {children}
        </div>
      </div>
    </CoreContextProvider>
  );
}
