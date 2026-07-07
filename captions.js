/**
 * Draws a caption on the provided canvas context with a pill-shaped background.
 * @param {CanvasRenderingContext2D} ctx - The canvas 2D rendering context.
 * @param {string} text - The caption text to draw.
 * @param {number} canvasWidth - The width of the canvas.
 * @param {number} canvasHeight - The height of the canvas.
 * @param {Object} [style] - Optional styling overrides.
 */
export function drawCaption(ctx, text, canvasWidth, canvasHeight, style = {}) {
    if (!text) return;

    const {
        fontSize = 32,
        fontFamily = 'Arial, sans-serif',
        fontColor = '#ffffff',
        backgroundColor = 'rgba(0, 0, 0, 0.75)',
        paddingX = 24,
        paddingY = 12,
        marginBottom = 60,
        borderRadius = 20
    } = style;

    ctx.save();
    
    // Set up text styling
    ctx.font = `bold ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Measure text to determine pill dimensions
    const metrics = ctx.measureText(text);
    const textHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || fontSize;
    const textWidth = metrics.width;
    
    const pillWidth = textWidth + paddingX * 2;
    const pillHeight = textHeight + paddingY * 2;
    
    const rectX = (canvasWidth - pillWidth) / 2;
    const rectY = canvasHeight - marginBottom - pillHeight;
    
    // Draw the pill-shaped background
    ctx.fillStyle = backgroundColor;
    
    if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(rectX, rectY, pillWidth, pillHeight, borderRadius);
        ctx.fill();
    } else {
        // Fallback for older browsers without roundRect support
        ctx.beginPath();
        ctx.moveTo(rectX + borderRadius, rectY);
        ctx.lineTo(rectX + pillWidth - borderRadius, rectY);
        ctx.quadraticCurveTo(rectX + pillWidth, rectY, rectX + pillWidth, rectY + borderRadius);
        ctx.lineTo(rectX + pillWidth, rectY + pillHeight - borderRadius);
        ctx.quadraticCurveTo(rectX + pillWidth, rectY + pillHeight, rectX + pillWidth - borderRadius, rectY + pillHeight);
        ctx.lineTo(rectX + borderRadius, rectY + pillHeight);
        ctx.quadraticCurveTo(rectX, rectY + pillHeight, rectX, rectY + pillHeight - borderRadius);
        ctx.lineTo(rectX, rectY + borderRadius);
        ctx.quadraticCurveTo(rectX, rectY, rectX + borderRadius, rectY);
        ctx.closePath();
        ctx.fill();
    }
    
    // Draw the caption text
    ctx.fillStyle = fontColor;
    ctx.fillText(text, canvasWidth / 2, rectY + pillHeight / 2);
    
    ctx.restore();
}

/**
 * Returns the active caption text for a given timestamp.
 * @param {Array} captions - Array of caption objects with 'start', 'end', and 'text' properties.
 * @param {number} timeSeconds - The current playback time in seconds.
 * @returns {string|null} The active caption text, or null if no caption is active.
 */
export function getCaptionAtTime(captions, timeSeconds) {
    if (!captions || !captions.length) return null;
    
    for (let i = 0; i < captions.length; i++) {
        const caption = captions[i];
        if (timeSeconds >= caption.start && timeSeconds <= caption.end) {
            return caption.text;
        }
    }
    
    return null;
}
