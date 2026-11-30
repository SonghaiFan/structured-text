import React from "react";
/** @param {{article:any,variant?:string,onClick?:any}} props */
export default function NewsCard({
  article,
  variant = "detailed",
  onClick = undefined,
}) {
  const baseClasses =
    "bg-white rounded-lg shadow hover:shadow-xl transition-shadow duration-200";

  const variants = {
    preview: (
      <article
        className={`${baseClasses} p-2.5 h-full flex flex-col`}
        onClick={onClick}
        role={onClick ? "button" : "article"}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={(e) => {
          if (
            e.target === e.currentTarget &&
            onClick &&
            (e.key === "Enter" || e.key === " ")
          ) {
            e.preventDefault();
            onClick(e);
          }
        }}
      >
        <div className="flex justify-between items-start">
          <time className="text-xs text-gray-500">{article.time}</time>
        </div>
        <h3 className="text-sm font-semibold text-gray-900 mb-1 line-clamp-1">
          {article.title}
        </h3>
        <p className="text-xs text-gray-600 line-clamp-2">{article.content}</p>
      </article>
    ),

    compact: (
      <article
        className={`${baseClasses} p-4 h-full flex flex-col`}
        onClick={onClick}
        role={onClick ? "button" : "article"}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={(e) => {
          if (
            e.target === e.currentTarget &&
            onClick &&
            (e.key === "Enter" || e.key === " ")
          ) {
            e.preventDefault();
            onClick(e);
          }
        }}
      >
        <div className="flex justify-between items-start mb-2">
          <time className="text-xs text-gray-500">{article.time}</time>
        </div>
        <h3 className="text-base font-semibold text-gray-900 mb-2">
          {article.title}
        </h3>
        <p className="text-sm text-gray-600 flex-grow">{article.content}</p>
      </article>
    ),

    detailed: (
      <article
        className={`${baseClasses} p-6 md:p-8 w-full mx-auto max-w-3xl max-h-[50vh] overflow-y-auto`}
        onClick={onClick}
        role={onClick ? "button" : "article"}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={(e) => {
          if (
            e.target === e.currentTarget &&
            onClick &&
            (e.key === "Enter" || e.key === " ")
          ) {
            e.preventDefault();
            onClick(e);
          }
        }}
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <time className="text-sm text-gray-500">{article.time}</time>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
              {article.title}
            </h2>
          </div>
          <p className="text-base md:text-lg text-gray-600 leading-relaxed whitespace-pre-line">
            {article.content}
          </p>
        </div>
      </article>
    ),
  };

  return variants[variant] || variants.detailed;
}
