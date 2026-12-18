"use client";

import React from "react";

export interface PublicNavTabItem {
  key: string;
  label: string;
  href?: string;
  icon?: React.ComponentType<{ className?: string }>;
  isDevelopment?: boolean;
  title?: string;
}

export interface PublicNavTabsProps {
  tabs: PublicNavTabItem[];
  activeKey: string;
  onSelectTab?: (key: string) => void;
  ariaLabel?: string;
  className?: string;
  containerClassName?: string;
}

export const PublicNavTabs: React.FC<PublicNavTabsProps> = ({
  tabs,
  activeKey,
  onSelectTab,
  ariaLabel = "Navigasi Sub-Menu Dashboard",
  className = "",
  containerClassName = "w-full md:w-[calc(100%-4rem)] md:ml-16 px-4 sm:px-6 lg:px-8",
}) => {
  if (!tabs || tabs.length === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className={`sticky top-[65px] sm:top-[81px] z-30 w-full border-b border-[#DDE5DF] bg-white/95 shadow-2xs backdrop-blur-sm ${className}`}
    >
      <div className={containerClassName}>
        <div className="flex items-center gap-1.5 overflow-x-auto py-2 sm:gap-2">
          {tabs.map((tab) => {
            const isActive = tab.key === activeKey;
            const Icon = tab.icon;

            const stateClass = isActive
              ? "bg-[#16823B] font-bold text-white shadow-2xs"
              : tab.isDevelopment
              ? "font-medium text-[#5F6B63]/85 hover:bg-[#EAF3EC] hover:text-[#17231B]"
              : "font-semibold text-[#5F6B63] hover:bg-[#EAF3EC] hover:text-[#17231B]";

            const baseClass = `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs whitespace-nowrap transition-all cursor-pointer select-none ${stateClass}`;

            const content = (
              <>
                {Icon && (
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? "text-white" : "text-[#5F6B63]"
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                {tab.isDevelopment && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      isActive ? "bg-white/80" : "bg-amber-400"
                    }`}
                  />
                )}
              </>
            );

            if (tab.href && !onSelectTab) {
              return (
                <a
                  key={tab.key}
                  href={tab.href}
                  title={tab.title}
                  aria-current={isActive ? "page" : undefined}
                  className={baseClass}
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectTab?.(tab.key)}
                title={tab.title}
                suppressHydrationWarning
                aria-current={isActive ? "page" : undefined}
                className={baseClass}
              >
                {content}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
