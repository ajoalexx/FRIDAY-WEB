import cv2
import mediapipe as mp
import numpy as np
import math
import time

from mediapipe.tasks import python
from mediapipe.tasks.python import vision

# -------- CONFIG --------
model_path = "hand_landmarker.task"

# -------- MEDIAPIPE SETUP --------
BaseOptions = python.BaseOptions
HandLandmarker = vision.HandLandmarker
HandLandmarkerOptions = vision.HandLandmarkerOptions
VisionRunningMode = vision.RunningMode

options = HandLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=model_path),
    running_mode=VisionRunningMode.VIDEO,
    num_hands=1
)

# -------- CAMERA --------
cap = cv2.VideoCapture(0)

# -------- OBJECT --------
box_x, box_y = 300, 300
box_size = 80
dragging = False

def distance(p1, p2):
    return math.hypot(p2[0] - p1[0], p2[1] - p1[1])

# -------- MAIN LOOP --------
with HandLandmarker.create_from_options(options) as landmarker:

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame = cv2.flip(frame, 1)
        h, w, _ = frame.shape

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)

        timestamp = int(time.time() * 1000)
        result = landmarker.detect_for_video(mp_image, timestamp)

        pinch = False
        ix, iy = 0, 0

        if result.hand_landmarks:
            for hand in result.hand_landmarks:

                # Get thumb tip (4) and index tip (8)
                thumb = hand[4]
                index = hand[8]

                tx, ty = int(thumb.x * w), int(thumb.y * h)
                ix, iy = int(index.x * w), int(index.y * h)

                # Draw landmarks
                cv2.circle(frame, (tx, ty), 8, (255, 0, 0), -1)
                cv2.circle(frame, (ix, iy), 8, (0, 255, 0), -1)

                # Distance for pinch
                dist = distance((tx, ty), (ix, iy))

                if dist < 40:
                    pinch = True

        # -------- DRAG LOGIC --------
        if pinch:
            # Check if finger is inside box
            if (box_x - box_size < ix < box_x + box_size and
                box_y - box_size < iy < box_y + box_size):
                dragging = True
        else:
            dragging = False

        # Move box
        if dragging:
            # Smooth movement
            box_x = int(0.7 * box_x + 0.3 * ix)
            box_y = int(0.7 * box_y + 0.3 * iy)

        # -------- DRAW BOX --------
        cv2.rectangle(
            frame,
            (box_x - box_size, box_y - box_size),
            (box_x + box_size, box_y + box_size),
            (0, 255, 255),
            -1
        )

        # -------- UI TEXT --------
        cv2.putText(frame, "Pinch to Drag Box",
                    (10, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    1, (255, 255, 255), 2)

        cv2.imshow("AR Drag & Drop (No mp.solutions)", frame)

        if cv2.waitKey(1) & 0xFF == 27:
            break

cap.release()
cv2.destroyAllWindows()