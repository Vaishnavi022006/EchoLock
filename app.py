from flask import Flask, request, jsonify
from flask_cors import CORS
import librosa
import numpy as np
import os
import json
from scipy.spatial.distance import cosine
import tempfile
import base64
import io

app = Flask(__name__)
CORS(app)

# In-memory storage for demo (use database in production)
users = {}

def extract_mfcc(audio_data, sr=16000):
    """Extract MFCC features from audio data"""
    try:
        # Validate audio data
        if len(audio_data) == 0:
            raise ValueError("Audio data is empty")

        # Check if audio has content (not just silence)
        if np.max(np.abs(audio_data)) < 0.01:
            raise ValueError("Audio appears to be silent or too quiet")

        # Normalize audio
        audio_data = audio_data / np.max(np.abs(audio_data))

        # Extract MFCC (13 coefficients, 40ms window, 20ms hop)
        mfcc = librosa.feature.mfcc(y=audio_data, sr=sr, n_mfcc=13,
                                    n_fft=int(0.04 * sr), hop_length=int(0.02 * sr))

        # Take mean across time to get fixed-length feature vector
        mfcc_mean = np.mean(mfcc, axis=1)

        # Validate MFCC features
        if np.any(np.isnan(mfcc_mean)) or np.any(np.isinf(mfcc_mean)):
            raise ValueError("MFCC extraction produced invalid values")

        print(f"MFCC extracted successfully: shape={mfcc_mean.shape}, values={mfcc_mean[:3]}")
        return mfcc_mean

    except Exception as e:
        print(f"MFCC extraction failed: {str(e)}")
        raise ValueError(f"MFCC extraction failed: {str(e)}")

def cosine_similarity(vec1, vec2):
    """Calculate cosine similarity between two vectors"""
    return 1 - cosine(vec1, vec2)

def detect_spoofing(audio_data, sr):
    """Basic anti-spoofing: check for unnatural patterns"""
    # Check for silence (too much zero energy)
    energy = np.sum(audio_data ** 2)
    if energy < 0.01:  # Very low energy
        return True

    # Check for perfect periodicity (synthetic voice)
    autocorr = np.correlate(audio_data, audio_data, mode='full')
    autocorr = autocorr[autocorr.size // 2:]
    peaks = np.where(autocorr > 0.8 * np.max(autocorr))[0]
    if len(peaks) > 1 and peaks[1] - peaks[0] < sr * 0.01:  # Very regular pattern
        return True

    # Check for clipping (digital artifacts)
    if np.max(np.abs(audio_data)) >= 0.99:
        return True

    return False

@app.route('/enroll', methods=['POST'])
def enroll():
    try:
        print("=== ENROLL REQUEST RECEIVED ===")
        print(f"Method: {request.method}")
        print(f"Content-Type: {request.content_type}")
        raw_data = request.get_data(as_text=True)
        print(f"Raw data length: {len(raw_data)}")
        print(f"Raw data preview: {raw_data[:200]}...")

        if not raw_data:
            return jsonify({'success': False, 'error': 'No request body received'}), 400

        try:
            data = request.get_json(force=True)
            print(f"Parsed JSON: {data}")
        except Exception as json_error:
            print(f"JSON parsing failed: {str(json_error)}")
            return jsonify({'success': False, 'error': f'Invalid JSON format: {str(json_error)}'}), 400

        username = data.get('username')
        audio_base64 = data.get('audio')

        if not username or not audio_base64:
            return jsonify({'success': False, 'error': 'Username and audio required'}), 400

        if username in users:
            return jsonify({'success': False, 'error': 'User already exists'}), 400

        # Decode base64 audio
        try:
            audio_bytes = base64.b64decode(audio_base64)
            print(f"Decoded audio bytes: {len(audio_bytes)} bytes")
        except Exception as decode_error:
            return jsonify({'success': False, 'error': f'Invalid base64 audio data: {str(decode_error)}'}), 400

        # Determine file extension based on content (simple check)
        if audio_bytes.startswith(b'RIFF') and b'WAVE' in audio_bytes[:12]:
            suffix = '.wav'
        else:
            suffix = '.webm'

        # Save audio to temporary file
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp_file:
            temp_file.write(audio_bytes)
            audio_path = temp_file.name

        # Process audio
        try:
            print(f"Processing audio: {len(audio_bytes)} bytes, format: {suffix}")

            if suffix == '.wav':
                import soundfile as sf
                audio_data, sr = sf.read(audio_path)
                if audio_data.ndim > 1:
                    audio_data = audio_data.mean(axis=1)  # Convert to mono
                print(f"Audio loaded with soundfile: sr={sr}, duration={len(audio_data)/sr:.2f}s")
            else:
                # For WebM, use librosa (requires FFmpeg)
                audio_data, sr = librosa.load(audio_path, sr=None, mono=True)
                print(f"Audio loaded with librosa: sr={sr}, duration={len(audio_data)/sr:.2f}s")

            # Validate audio data
            if audio_data is None or len(audio_data) == 0:
                return jsonify({'success': False, 'error': 'No audio data could be extracted from the recording'}), 400

            # Ensure minimum audio length (at least 1 second)
            min_samples = sr * 1
            if len(audio_data) < min_samples:
                return jsonify({'success': False, 'error': f'Audio too short. Please record for at least 1 second. Got {len(audio_data)/sr:.1f} seconds.'}), 400

            # Check for spoofing
            if detect_spoofing(audio_data, sr):
                return jsonify({'success': False, 'error': 'Voice recording appears to be spoofed or artificial'}), 400

            # Extract MFCC features
            mfcc_features = extract_mfcc(audio_data, sr)

            # Validate MFCC before storing
            if len(mfcc_features) != 13:
                return jsonify({'success': False, 'error': 'Invalid MFCC features extracted'}), 400

            # Store user data
            users[username] = {
                'mfcc': mfcc_features.tolist(),
                'sample_rate': sr,
                'enrolled_at': str(np.datetime64('now'))
            }

            print(f"User {username} enrolled successfully with MFCC shape: {mfcc_features.shape}")
            return jsonify({'success': True, 'message': 'Voice enrolled successfully! You can now encrypt and unlock files with your voice.'})

        except Exception as processing_error:
            print(f"Audio processing failed: {str(processing_error)}")
            return jsonify({
                'success': False,
                'error': f'Audio processing failed: {str(processing_error)}.'
            }), 400
        finally:
            # Clean up temporary file
            try:
                os.unlink(audio_path)
            except:
                pass

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/verify', methods=['POST'])
def verify():
    try:
        data = request.get_json()
        username = data.get('username')
        audio_base64 = data.get('audio')

        if not username or not audio_base64:
            return jsonify({'success': False, 'error': 'Username and audio required'}), 400

        if username not in users:
            return jsonify({'success': False, 'error': 'User not found'}), 404

        # Decode base64 audio
        try:
            audio_bytes = base64.b64decode(audio_base64)
            print(f"Decoded verification audio bytes: {len(audio_bytes)} bytes")
        except Exception as decode_error:
            return jsonify({'success': False, 'similarityScore': 0.0, 'error': f'Invalid base64 audio data: {str(decode_error)}'}), 400

        # Determine file extension based on content (simple check)
        if audio_bytes.startswith(b'RIFF') and b'WAVE' in audio_bytes[:12]:
            suffix = '.wav'
        else:
            suffix = '.webm'

        # Save audio to temporary file
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temp_file:
            temp_file.write(audio_bytes)
            audio_path = temp_file.name

        # Process audio
        try:
            print(f"Processing verification audio: {len(audio_bytes)} bytes, format: {suffix}")

            if suffix == '.wav':
                import soundfile as sf
                audio_data, sr = sf.read(audio_path)
                if audio_data.ndim > 1:
                    audio_data = audio_data.mean(axis=1)  # Convert to mono
                print(f"Verification audio loaded with soundfile: sr={sr}, duration={len(audio_data)/sr:.2f}s")
            else:
                # For WebM, use librosa (requires FFmpeg)
                audio_data, sr = librosa.load(audio_path, sr=None, mono=True)
                print(f"Verification audio loaded with librosa: sr={sr}, duration={len(audio_data)/sr:.2f}s")

            # Validate audio data
            if audio_data is None or len(audio_data) == 0:
                return jsonify({'success': False, 'similarityScore': 0.0, 'error': 'No audio data could be extracted from the recording'}), 400

            # Ensure minimum audio length
            min_samples = sr * 1
            if len(audio_data) < min_samples:
                return jsonify({'success': False, 'similarityScore': 0.0, 'error': f'Audio too short. Please record for at least 1 second.'}), 400

            # Check for spoofing
            if detect_spoofing(audio_data, sr):
                return jsonify({'success': False, 'similarityScore': 0.0, 'error': 'Voice recording appears to be spoofed or artificial'}), 400

            # Extract MFCC features
            mfcc_features = extract_mfcc(audio_data, sr)

            # Get stored features
            stored_mfcc = np.array(users[username]['mfcc'])

            # Calculate similarity
            similarity = cosine_similarity(mfcc_features, stored_mfcc)

            # Check threshold (changed to 0.50 for more realistic matching)
            threshold = 0.50
            success = similarity >= threshold

            print(f"Voice verification: similarity={similarity:.3f}, threshold={threshold}, success={success}")

            return jsonify({
                'success': success,
                'similarityScore': float(similarity),
                'message': f'Voice similarity: {similarity:.1f}% (required: {threshold*100:.0f}%+)'
            })

        except Exception as processing_error:
            print(f"Verification audio processing failed: {str(processing_error)}")
            return jsonify({
                'success': False,
                'similarityScore': 0.0,
                'error': f'Audio processing failed: {str(processing_error)}.'
            }), 400
        finally:
            # Clean up temporary file
            try:
                os.unlink(audio_path)
            except:
                pass

    except Exception as e:
        return jsonify({'success': False, 'similarityScore': 0.0, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)