export default function ScrollIndicator() {
    return (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <div className="w-6 h-10 border-2 border-primary/50 rounded-full flex justify-center">
                <div className="w-1.5 h-3 bg-primary rounded-full mt-2 animate-pulse" />
            </div>
        </div>
    )
}