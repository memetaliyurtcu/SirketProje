"use client"

import Image from "next/image"

interface ProjectLogoProps {
    className?: string;
}

export default function ProjectLogo({ className }: ProjectLogoProps) {
    return (
        <div className={className}>
            <Image
                src="/branding/logo-transparent.png"
                alt="Project Logo"
                width={150}
                height={75}
                className="object-contain w-full h-full"
            />
        </div>
    )
} 