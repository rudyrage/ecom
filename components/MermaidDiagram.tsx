"use client";

import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface MermaidDiagramProps {
    code: string;
    id: string;
    title: string;
}

const MermaidDiagram = ({ code, id, title }: MermaidDiagramProps) => {
    const [svgData, setSvgData] = useState<string>("");
    const elementRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        mermaid.initialize({
            startOnLoad: true,
            theme: "default",
            securityLevel: "loose",
        });

        const renderDiagram = async () => {
            try {
                const { svg } = await mermaid.render(id, code);
                setSvgData(svg);
            } catch (error) {
                console.error("Mermaid failed to render", error);
                // Mermaid puts error text in the DOM automatically if it fails,
                // but we might want to handle it more gracefully
            }
        };

        renderDiagram();
    }, [code, id]);

    const handleDownload = () => {
        if (!elementRef.current) return;

        const svgElement = elementRef.current.querySelector("svg");
        if (!svgElement) return;

        // Clone SVG to avoid modifying the visible one
        const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;

        // Explicitly set width/height from bounding box if missing
        const bbox = svgElement.getBoundingClientRect();
        clonedSvg.setAttribute("width", bbox.width.toString());
        clonedSvg.setAttribute("height", bbox.height.toString());
        clonedSvg.style.backgroundColor = "white"; // Ensure white background

        const svgData = new XMLSerializer().serializeToString(clonedSvg);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const img = new Image();

        // High resolution scaling
        const scale = 2;
        canvas.width = bbox.width * scale;
        canvas.height = bbox.height * scale;

        img.onload = () => {
            if (!ctx) return;
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(scale, scale);
            ctx.drawImage(img, 0, 0);

            const a = document.createElement("a");
            a.download = `${title.replace(/\s+/g, "_").toLowerCase()}.png`;
            a.href = canvas.toDataURL("image/png");
            a.click();
        };

        img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
    };

    return (
        <div className="border rounded-lg p-6 bg-white dark:bg-gray-800 shadow-sm my-8">
            <div className="flex justify-between items-center mb-4 border-b dark:border-gray-700 pb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
                <Button onClick={handleDownload} variant="outline" size="sm" className="dark:text-white dark:border-gray-600 dark:hover:bg-gray-700">
                    <Download className="mr-2 h-4 w-4" />
                    Download PNG
                </Button>
            </div>
            <div
                ref={elementRef}
                className="mermaid-container overflow-x-auto flex justify-center py-4"
                dangerouslySetInnerHTML={{ __html: svgData }}
            />
        </div>
    );
};

export default MermaidDiagram;
