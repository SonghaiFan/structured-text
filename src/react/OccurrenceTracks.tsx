"use client";
import "./register-transitions";
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import {
  type OccurrenceCategory,
  type OccurrenceAxis,
} from "../collection/occurrence-layout";
import { projectNativeOccurrences } from "./bridges/occurrences";
import { targetKey } from "../collection/scope";
import { TIME_LABELS } from "../collection/model";
import { useText, useTextScope } from "./text-context";
import { revealInViewports } from "./view-viewport";
import { EntityDisplay } from "../native/narrative/components/features/narrative/entity/entity-display";
import { CenterControlContext } from "../native/narrative/contexts/center-control-context";
import { TooltipProvider } from "../native/narrative/contexts/tooltip-context";
import type { EntityRenderBridge } from "../native/narrative/components/features/narrative/entity/entity-bridge";
export type OccurrenceTracksProps = OccurrenceAxis & {
  category: OccurrenceCategory;
  followSelection?: boolean;
  label?: string;
  className?: string;
  timeZone?: string;
  locale?: string;
};
export function OccurrenceTracks(props: OccurrenceTracksProps) {
  const { index, selection, select, activeLeafByItem } = useText();
  const { spec, filter } = useTextScope({ branches: "all" });
  const root = useRef<HTMLElement>(null),
    frame = useRef(0);
  let leaf: string | undefined,
    pending = false;
  if (
    spec.level === "blocks" &&
    index.resolve({ kind: "item", itemId: spec.itemId }).item.content
      .structure === "tree"
  ) {
    leaf = activeLeafByItem[spec.itemId] ?? index.initialLeaf(spec.itemId);
    if (selection?.kind === "block" && selection.itemId === spec.itemId)
      leaf = index.branchFor(selection, leaf).activeLeafId ?? leaf;
    pending = !leaf && index.scope(spec).length > 0;
  }
  const universe = pending ? [] : index.project(spec, { activeLeafId: leaf });
  const visible = pending
    ? []
    : index.project(spec, { activeLeafId: leaf, filter });
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat(props.locale ?? "zh-CN", {
        timeZone: props.timeZone ?? "UTC",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
    [props.locale, props.timeZone],
  );
  const format = useCallback(
    (date: Date) => formatter.format(date),
    [formatter],
  );
  const signature = JSON.stringify([
    universe,
    visible,
    props.category,
    props.axis,
    props.timeField,
    props.order,
  ]);
  const projection = useMemo(
    () =>
      projectNativeOccurrences(
        index,
        universe,
        visible,
        props.category,
        props,
        format,
      ),
    [index, signature, format],
  );
  const selected = selection
    ? targetKey(
        spec.level === "items"
          ? { kind: "item", itemId: selection.itemId }
          : selection,
      )
    : "";
  const selectedEventId =
    [...projection.byId].find(([, t]) => targetKey(t) === selected)?.[0] ??
    null;
  const setSelectedEventId = useCallback(
    (id: number | null) => {
      if (id === null) select(null);
      else {
        const t = projection.byId.get(id);
        if (t) select(t);
      }
    },
    [projection, select],
  );
  const locate = useCallback(() => {
    if (
      props.followSelection === false ||
      !selected ||
      !root.current?.clientWidth
    )
      return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const group = Array.from(
        root.current?.querySelectorAll<SVGGElement>(
          "[data-occurrence-target]",
        ) ?? [],
      ).find((n) => n.dataset.occurrenceTarget === selected);
      const node = group?.querySelector<SVGCircleElement>(".event-node");
      if (!node) return;
      let parent = node.parentElement;
      while (parent && parent !== root.current) {
        if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) {
          const a = node.getBoundingClientRect(),
            b = parent.getBoundingClientRect();
          if (a.top < b.top + 50 || a.bottom > b.bottom)
            parent.scrollTop += a.top - b.top - 65;
          if (a.left < b.left || a.right > b.right)
            parent.scrollLeft += a.left - b.left - 75;
        }
        parent = parent.parentElement;
      }
      revealInViewports(node as unknown as HTMLElement);
    });
  }, [selected, props.followSelection]);
  const decorate = useCallback(
    (svg: SVGSVGElement, header: HTMLDivElement) => {
      for (const group of Array.from(
        svg.querySelectorAll<SVGGElement>(".event-group"),
      )) {
        const id = Number(
            group
              .querySelector("[data-event-index]")
              ?.getAttribute("data-event-index"),
          ),
          target = projection.byId.get(id);
        if (!target) continue;
        group.dataset.occurrenceTarget = targetKey(target);
        group.setAttribute("role", "button");
        group.setAttribute("tabindex", "0");
        group.setAttribute(
          "aria-pressed",
          String(targetKey(target) === selected),
        );
        group.setAttribute(
          "aria-label",
          projection.events.find((e) => e.index === id)?.short_text ??
            targetKey(target),
        );
        group.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            group.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          }
        };
      }
      for (const label of Array.from(
        header.querySelectorAll<HTMLElement>(".entity-label"),
      )) {
        label.setAttribute("aria-label", label.textContent ?? "");
      }
      locate();
    },
    [projection, selected, locate],
  );
  const rowScale = useMemo<EntityRenderBridge["rowScale"]>(() => {
    if (props.axis !== "time") return undefined;
    const span = projection.domain
      ? projection.domain[1] - projection.domain[0]
      : 0;
    const tickFormat = new Intl.DateTimeFormat(props.locale ?? "zh-CN", {
      timeZone: props.timeZone ?? "UTC",
      ...(span > 86400000
        ? { month: "2-digit", day: "2-digit" }
        : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    });
    return (height) => {
      const scale = d3
        .scaleLinear()
        .domain(projection.timeDomain!)
        .range([0, height]);
      const ticks = projection.domain ? d3.ticks(...projection.domain, 5) : [];
      // Unknowns occupy explicitly labelled rows outside the real time domain, never fabricated timestamps.
      const unknown = new Set(projection.unknownTicks);
      const axis = d3
        .axisLeft(scale)
        .tickValues([...ticks, ...projection.unknownTicks])
        .tickFormat((v) =>
          unknown.has(Number(v)) ? "未知时间" : tickFormat.format(Number(v)),
        );
      return { scale, axis };
    };
  }, [props.axis, props.locale, props.timeZone, projection]);
  const bridge = useMemo<EntityRenderBridge>(
    () => ({
      universeEvents: projection.universeEvents,
      rowScale,
      onRender: decorate,
      timeAxis: props.axis === "time",
    }),
    [projection, rowScale, decorate, props.axis],
  );
  useEffect(() => {
    locate();
    const observer = new ResizeObserver(locate);
    if (root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [locate, projection]);
  return (
    <section
      ref={root}
      className={`st-occurrences ${props.className ?? ""}`}
      aria-label={props.label ?? "分布轨道"}
      data-occurrence-domain={JSON.stringify(projection.domain)}
      data-selected-target={selected}
    >
      {pending ? (
        <p>请选择阅读分支。</p>
      ) : (
        <div
          className="st-original st-native-occurrences"
          data-native-occurrences="entity"
        >
          <CenterControlContext.Provider
            value={{ selectedEventId, setSelectedEventId }}
          >
            <TooltipProvider resetKey={signature}>
              <EntityDisplay
                events={projection.events}
                bridge={bridge}
                initialAttribute={
                  props.category.field === "entities"
                    ? (props.category.attribute ?? "name")
                    : "name"
                }
                title={
                  props.label ??
                  `${props.category.field === "entities" ? "Entities" : "Topics"} X ${props.axis === "time" ? "Time" : "Paragraph"}`
                }
                rowAxisLabel={
                  props.axis === "time"
                    ? `${TIME_LABELS[props.timeField]} · ${props.timeZone ?? "UTC"}`
                    : "Paragraph Index"
                }
              />
            </TooltipProvider>
          </CenterControlContext.Provider>
        </div>
      )}
      {projection.unannotated > 0 && (
        <p className="st-occurrence-note">
          {projection.unannotated} 项未标注。
        </p>
      )}
    </section>
  );
}
