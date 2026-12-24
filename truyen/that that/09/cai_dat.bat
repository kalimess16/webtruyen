@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
echo ============================================
echo   CÀI ĐẶT CHƯƠNG TRÌNH DỊCH CHỮ TRÊN ẢNH
echo ============================================
echo.

set "PY=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"

if exist "%PY%" goto co_python

echo [1/3] Chưa có Python 3.12, đang cài...
where winget >nul 2>nul
if %errorlevel%==0 (
    winget install -e --id Python.Python.3.12 --scope user --silent --accept-package-agreements --accept-source-agreements
)
if exist "%PY%" goto co_python

echo     winget không dùng được, tải bộ cài trực tiếp từ python.org...
set "BOCAI=%TEMP%\python-3.12.10-amd64.exe"
curl.exe -L -o "%BOCAI%" https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe
if not exist "%BOCAI%" (
    echo LỖI: không tải được Python. Kiểm tra mạng rồi chạy lại.
    goto ket_thuc
)
"%BOCAI%" /quiet InstallAllUsers=0 PrependPath=1 Include_launcher=1
del "%BOCAI%" >nul 2>nul
if not exist "%PY%" (
    echo LỖI: cài Python không thành công.
    goto ket_thuc
)

:co_python
echo [1/3] Python: OK
"%PY%" --version
echo.

echo [2/3] Đang cài thư viện (pillow, rapidocr, numpy)...
"%PY%" -m pip install --disable-pip-version-check --no-warn-script-location -q --upgrade pip
"%PY%" -m pip install --disable-pip-version-check --no-warn-script-location -q pillow rapidocr_onnxruntime numpy
if errorlevel 1 (
    echo LỖI: cài thư viện không thành công. Kiểm tra mạng rồi chạy lại.
    goto ket_thuc
)
echo.

echo [3/3] Kiểm tra...
"%PY%" -c "import PIL, numpy, rapidocr_onnxruntime; from rapidocr_onnxruntime import RapidOCR; RapidOCR(); print('Thư viện và mô hình nhận chữ: OK')"
if errorlevel 1 (
    echo LỖI: kiểm tra không đạt.
    goto ket_thuc
)
echo.
echo CÀI ĐẶT XONG. Bấm đúp chay.bat để bắt đầu dịch.

:ket_thuc
echo.
pause
