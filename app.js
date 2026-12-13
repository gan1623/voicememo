document.title = "音声メモアプリ TEST-01";

document.body.insertAdjacentHTML(
    "afterbegin",
    "<p>DEBUG VERSION 01</p>"
);

// HTML要素の取得
const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
// const audioPlayer = document.getElementById("audioPlayer");
const statusMessage = document.getElementById("statusMessage");
const memoTitle = document.getElementById("memoTitle");
const recordingTime = document.getElementById("recordingTime");
const memoList = document.getElementById("memoList");
const memoCount = document.getElementById("memoCount");

// 録音処理に使用する変数
let mediaStream = null;
// let mediaRecorder = null;
// let audioChunks = [];
// let audioURL = null;

// 録音時間の管理
let recordingStartTime = 0;
let recordingStartTick = 0;
let recordingDuration = 0;
let timerId = null;

// 音声メモの管理
let memos = [];

// Object URLの管理
let audioURLs = [];

// アプリケーションの状態
const STATE = {
    IDLE: "idle",
    STARTING: "starting",
    RECORDING: "recording",
    STOPPING: "stopping",
    SAVING: "saving"
};

let appState = STATE.IDLE;

// データベースの設定
const DB_NAME = "voicememoDB";
const DB_VERSION = 1;
const STORE_NAME = "memos";

// データベースへの接続
let db = null;

// データベースの利用可否
let databaseReady = false;

// データベースの処理状態
let databaseBusy = false;

// 録音開始処理
// async function startRecording() {

//     // startButton.disabled = true;
//     // stopButton.disabled = true;

//     if (appState !== STATE.IDLE || !databaseReady || databaseBusy){
//         return
//     }
    
//     setState(STATE.STARTING)
//     // releaseAudioURLs();

//     statusMessage.textContent = "マイクを起動しています。";

//     try {

//         // マイクから音声を取得
//         mediaStream =
//             await navigator.mediaDevices.getUserMedia({
//                 audio: true
//             });

//         // MediaRecorderの生成
//         mediaRecorder = new MediaRecorder(mediaStream);

//         // 録音データの初期化
//         audioChunks = [];

//         // イベントリスナーの登録
//         mediaRecorder.addEventListener(
//             "dataavailable",
//             handleDataAvailable
//         );

//         mediaRecorder.addEventListener(
//             "stop",
//             handleRecordingStop
//         );

//         mediaRecorder.addEventListener(
//             "error",
//             handleRecordingError
//         );

//         // // 再生中の音声を停止
//         // audioPlayer.pause();

//         // 録音開始
//         mediaRecorder.start(1000);

//         // stopButton.disabled = false;

//         startTimer();
//         setState(STATE.RECORDING);

//         statusMessage.textContent = "録音中です。";

//     } catch (error) {

//         handleRecordingError(error);

//     }

// }
async function startRecording() {

    if (appState !== STATE.IDLE ||
        !databaseReady || databaseBusy) {
        return;
    }

    setState(STATE.STARTING);

    statusMessage.textContent = "マイクを起動しています。";

    let stream = null;

    try {

        // マイクから音声を取得
        stream =
            await navigator.mediaDevices.getUserMedia({
                audio: true
            });

        // 録音ごとに音声チャンクを管理
        const chunks = [];

        // MediaRecorderの生成
        const recorder = new MediaRecorder(stream);

        mediaRecorder = recorder;

        // 録音データの取得
        recorder.ondataavailable = (event) => {

            if (event.data.size > 0) {
                chunks.push(event.data);
            }

        };

        // 録音終了時の処理
        recorder.onstop = () => {

            const audioBlob = new Blob(chunks, {
                type: chunks[0]?.type || recorder.mimeType
            });

            // マイクの解放
            stream.getTracks().forEach(
                track => track.stop()
            );

            mediaRecorder = null;

            handleRecordingStop(audioBlob);

        };

        // エラー発生時の処理
        recorder.onerror = (event) => {

            recorder.onstop = null;
            recorder.ondataavailable = null;

            stream.getTracks().forEach(
                track => track.stop()
            );

            mediaRecorder = null;

            handleRecordingError(event.error);

        };

        // 録音開始
        recorder.start();

        startTimer();

        setState(STATE.RECORDING);

        statusMessage.textContent = "録音中です。";

    } catch (error) {

        if (stream !== null) {

            stream.getTracks().forEach(
                track => track.stop()
            );

        }

        mediaRecorder = null;

        handleRecordingError(error);

    }

}

// 録音停止処理
// function stopRecording() {

//     if(appState !== STATE.RECORDING) {
//         return;
//     }

//     if (mediaRecorder !== null &&
//         mediaRecorder.state === "recording") {

//         // stopButton.disabled = true;
//         setState(STATE.STOPPING)

//         stopTimer();

//         statusMessage.textContent =
//             "録音を終了しています。";

//         mediaRecorder.stop();

//     }

// }
function stopRecording() {

    if (appState !== STATE.RECORDING) {
        return;
    }

    if (mediaRecorder !== null &&
        mediaRecorder.state === "recording") {

        setState(STATE.STOPPING);

        stopTimer();

        statusMessage.textContent =
            "録音を終了しています。";

        mediaRecorder.stop();

    }

}

// // 録音データ取得処理
// function handleDataAvailable(event) {

//     if (event.data.size > 0) {

//         audioChunks.push(event.data);

//     }

// }


// // 録音終了時の処理
// async function handleRecordingStop() {

//     stopTimer()
//     setState(STATE.SAVING)

//     try {

//         // 録音データの生成
//         const audioBlob = new Blob(audioChunks, {
//             type: mediaRecorder.mimeType
//         });
//         // const audioBlob = new Blob(audioChunks, {
//         //     type: audioChunks[0]?.type || mediaRecorder.mimeType
//         // });

//         // デバッグ用
//         alert(
//             "チャンク数：" + audioChunks.length +
//             "\nデータサイズ：" + audioBlob.size +
//             "\nMIMEタイプ：" + audioBlob.type +
//             "\n録音時間：" + recordingDuration
//         );

//         // // デバッグ用
//         // console.log(audioBlob.size, audioBlob.type);

//         // const testAudio = document.createElement("audio");
//         // testAudio.controls = true;
//         // testAudio.src = URL.createObjectURL(audioBlob);
//         // document.body.appendChild(testAudio);

//         // マイクの解放
//         releaseMicrophone();

//         audioChunks = [];

//         // 録音データの確認
//         if (audioBlob.size === 0) {

//             handleRecordingError(
//                 new Error("録音データがありません。")
//             );

//             return;

//         }

//         const memo = createMemo(audioBlob);
//         // await addMemo(memo)
//         // memoTitle.value = "";
//         // renderMemoList();
//         await addMemo(memo);
//         memoTitle.value = "";
        
//         // 空の一覧に表示されているメッセージを削除
//         if (memos.length === 1) {
//             memoList.replaceChildren();
//         }
        
//         // 新しい音声メモだけを先頭に追加
//         memoList.prepend(createMemoCard(memo));        

//         // 登録件数を更新
//         memoCount.textContent = memos.length;
        
//         statusMessage.textContent = "音声メモを登録しました。";

//     } catch (error) {
//         console.error(error);
//         statusMessage.textContent =
//             "登録失敗：" + error.name + "：" + error.message;

//     } finally {

//         releaseMicrophone();
//         audioChunks = [];
//         setState(STATE.IDLE)

//     }

// }
async function handleRecordingStop(audioBlob) {

    stopTimer();

    setState(STATE.SAVING);

    try {

        // 録音データの確認
        if (audioBlob.size === 0) {

            throw new Error("録音データがありません。");

        }

        // 音声メモの生成
        const memo = createMemo(audioBlob);

        // 音声メモの登録
        await addMemo(memo);

        // タイトルの初期化
        memoTitle.value = "";

        // 一覧表示の更新
        renderMemoList();

        statusMessage.textContent =
            "音声メモを登録しました。";

    } catch (error) {

        console.error(error);

        statusMessage.textContent =
            "登録失敗：" + error.message;

    } finally {

        setState(STATE.IDLE);

    }

}

// // マイクの解放
// function releaseMicrophone() {

//     if (mediaStream !== null) {

//         mediaStream.getTracks().forEach(
//             track => track.stop()
//         );

//         mediaStream = null;

//     }

// }


// エラー処理
// function handleRecordingError(error) {

//     stopTimer()

//     console.error(error);

//     if (mediaRecorder !== null) {

//         mediaRecorder.removeEventListener(
//             "stop",
//             handleRecordingStop
//         );

//     }

//     releaseMicrophone();

//     audioChunks = [];

//     // startButton.disabled = false;
//     // stopButton.disabled = true;
//     setState(STATE.IDLE)

//     statusMessage.textContent =
//         "録音処理でエラーが発生しました。";

// }
function handleRecordingError(error) {

    stopTimer();

    console.error(error);

    setState(STATE.IDLE);

    statusMessage.textContent =
        "録音処理でエラーが発生しました。";

}

// 時間の表示形式への変換
function formatDuration(milliseconds) {

    const totalSeconds =
        Math.floor(milliseconds / 1000);

    const minutes =
        Math.floor(totalSeconds / 60);

    const seconds =
        totalSeconds % 60;

    return String(minutes).padStart(2, "0") +
           ":" +
           String(seconds).padStart(2, "0");

}

// 録音時間の更新
function updateRecordingTime() {

    recordingDuration =
        performance.now() - recordingStartTick;

    recordingTime.textContent =
        formatDuration(recordingDuration);

}

// タイマーの開始
function startTimer() {

    recordingStartTime = Date.now();
    recordingStartTick = performance.now();
    recordingDuration = 0;
    recordingTime.textContent = "00:00";

    timerId = setInterval(
        updateRecordingTime,
        100
    );

}

// タイマーの停止
function stopTimer() {

    if (timerId !== null) {

        clearInterval(timerId);

        timerId = null;

        updateRecordingTime();

        recordingDuration = Math.round(recordingDuration);

    }

}

// アプリケーションの状態変更
function setState(state) {

    appState = state;

    updateUI();

}

// 画面表示の更新
// function updateUI() {

//     const isIdle =
//         appState === STATE.IDLE &&
//         databaseReady && 
//         !databaseBusy;

//     const isRecording =
//         appState === STATE.RECORDING;

//     memoTitle.disabled = !isIdle;

//     startButton.disabled = !isIdle;

//     stopButton.disabled = !isRecording;

//     recordingTime.classList.toggle(
//         "recording",
//         isRecording
//     );

//     // audioPlayer.controls = isIdle;

//     // if (!isIdle) {

//     //     audioPlayer.pause();

//     // }

//     memoList.querySelectorAll("audio")
//     .forEach(audio => {
//         audio.controls = isIdle;
//         if(!isIdle){
//             audio.pause();
//         }
//     });

//     // 削除ボタンの操作可否
//     memoList.querySelectorAll(".delete-button")
//         .forEach(button => {

//             button.disabled = !isIdle;

//         });
    
// }
function updateUI() {

    const isIdle =
        appState === STATE.IDLE &&
        databaseReady &&
        !databaseBusy;

    const isRecording =
        appState === STATE.RECORDING;

    memoTitle.disabled = !isIdle;

    startButton.disabled = !isIdle;

    stopButton.disabled = !isRecording;

    recordingTime.classList.toggle(
        "recording",
        isRecording
    );

    // 削除ボタンの操作可否
    memoList.querySelectorAll(".delete-button")
        .forEach(button => {

            button.disabled = !isIdle;

        });

}

// 録音日時の表示形式への変換
function formatDate(timestamp) {

    const date = new Date(timestamp);

    return date.toLocaleString("ja-JP");

}

// 音声メモの生成
function createMemo(audioBlob) {

    let title = memoTitle.value.trim();

    if (title === "") {

        title =
            formatDate(recordingStartTime);

    }

    return {
        id: crypto.randomUUID(),
        title: title,
        recordedAt: recordingStartTime,
        duration: recordingDuration,
        audioBlob: audioBlob
    };

}

// 音声メモの登録
async function addMemo(memo) {

    await insertMemoToDB(memo);
    memos.push(memo);

}

// Object URLの解放
function releaseAudioURLs() {

    const players = memoList.querySelectorAll("audio");

    players.forEach(audio => {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
    });

    audioURLs.forEach(url => {
        URL.revokeObjectURL(url);
    });

    audioURLs = [];

}

// 音声メモカードの生成
function createMemoCard(memo) {

    // カードの生成
    const card = document.createElement("article");
    card.className = "memo-card";

    // タイトルの生成
    const title = document.createElement("h3");
    title.textContent = memo.title;

    // 録音日時の生成
    const date = document.createElement("p");
    date.className = "memo-info";

    date.textContent = formatDate(memo.recordedAt);

    // 録音時間の生成
    const duration = document.createElement("p");
    duration.className = "memo-info";

    duration.textContent =
        "録音時間：" +
        formatDuration(memo.duration);

    // audio要素の生成
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";

    // Object URLの生成
    const url = URL.createObjectURL(memo.audioBlob);
    audioURLs.push(url);
    audio.src = url;

    // 再生時の処理
    audio.addEventListener("play", () => {

        if (appState !== STATE.IDLE || !databaseReady || databaseBusy) {

            audio.pause();

            return;

        }

        // 他の音声の再生を停止
        memoList.querySelectorAll("audio")
            .forEach(player => {

                if (player !== audio) {

                    player.pause();

                }

            });

    });

    // audio.addEventListener("error", () => {
    //     alert(
    //         "再生エラー：" + audio.error?.code +
    //         "\n詳細：" + audio.error?.message +
    //         "\nデータサイズ：" + memo.audioBlob.size +
    //         "\nMIMEタイプ：" + memo.audioBlob.type
    //     );
    // });

    // audio.addEventListener("loadedmetadata", () => {
    //     alert(
    //         "タイトル：" + memo.title +
    //         "\n再生時間：" + audio.duration +
    //         "\nデータサイズ：" + memo.audioBlob.size
    //     );
    // });
    
    // 削除ボタンの生成
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.textContent = "削除";

    // 削除ボタンのイベントリスナー
    deleteButton.addEventListener(
        "click",
        () => {

            handleDeleteMemo(memo.id);

        }
    );

    // カードに各要素を追加
    card.appendChild(title);
    card.appendChild(date);
    card.appendChild(duration);
    card.appendChild(audio);
    card.appendChild(deleteButton);

    return card;

}

// 音声メモの一覧表示
function renderMemoList() {

    // 以前のObject URLを解放
    releaseAudioURLs();

    // 一覧表示の初期化
    memoList.replaceChildren();

    // 登録件数の表示
    memoCount.textContent = memos.length + "件";

    // 音声メモが存在しない場合
    if (memos.length === 0) {

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "音声メモはありません。";

        memoList.appendChild(message);

        updateUI();

        return;

    }

    // 録音日時の降順に並べ替え
    memos.sort(
        (a, b) => b.recordedAt - a.recordedAt
    );

    // 音声メモの一覧を生成
    memos.forEach(memo => {
        const card = createMemoCard(memo);
        memoList.appendChild(card);
    });

    updateUI();

}

// 音声メモの削除
// 音声メモの削除
async function deleteMemo(memoId) {

    // データベースからの削除
    await deleteMemoFromDB(memoId);

    // 配列からの削除
    memos = memos.filter(
        memo => memo.id !== memoId
    );

}

// 削除ボタンの操作時の処理
async function handleDeleteMemo(memoId) {

    if (appState !== STATE.IDLE || !databaseReady || databaseBusy) {

        return;

    }

    const memo = memos.find(
        item => item.id === memoId
    );

    if (memo === undefined) {

        return;

    }

    const confirmed = confirm(
        "「" + memo.title +
        "」を削除しますか？"
    );

    if (!confirmed) {

        return;

    }

    databaseBusy = true;
    updateUI();

    statusMessage.textContent = "音声メモを削除しています。";

    try {
        await deleteMemo(memoId);

        renderMemoList();

        statusMessage.textContent = "音声メモを削除しました。";
    } catch(error) {
        console.error(error);
        statusMessage.textContent = "音声メモの削除に失敗しました。";
    } finally {
        databaseBusy = false;
        updateUI();
    }

}

// データベースを開く
function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            DB_NAME,
            DB_VERSION
        );

        // データベース構造の作成
        request.addEventListener(
            "upgradeneeded",
            (event) => {

                const database = event.target.result;

                if (!database.objectStoreNames
                    .contains(STORE_NAME)) {

                    database.createObjectStore(
                        STORE_NAME,
                        {
                            keyPath: "id"
                        }
                    );

                }

            }
        );

        // 接続成功時の処理
        request.addEventListener(
            "success",
            (event) => {

                resolve(event.target.result);

            }
        );

        // 接続失敗時の処理
        request.addEventListener(
            "error",
            (event) => {

                reject(event.target.error);

            }
        );

        // 接続が妨げられている場合
        request.addEventListener(
            "blocked",
            () => {

                statusMessage.textContent =
                    "他のタブを閉じてください。";

            }
        );

    });

}

// データベースへの登録
function insertMemoToDB(memo) {

    return new Promise((resolve, reject) => {

        const transaction =
            db.transaction(
                STORE_NAME,
                "readwrite"
            );

        const store = transaction.objectStore(STORE_NAME);

        transaction.addEventListener(
            "complete",
            () => {

                resolve();

            }
        );

        transaction.addEventListener(
            "abort",
            () => {

                reject(
                    transaction.error ||
                    new Error(
                        "登録処理が中断されました。"
                    )
                );

            }
        );

        store.add(memo);

    });

}

// データベースからの全件取得
function getAllMemosFromDB() {

    return new Promise((resolve, reject) => {

        const transaction =
            db.transaction(
                STORE_NAME,
                "readonly"
            );

        const store = transaction.objectStore(STORE_NAME);

        let result = [];

        const request = store.getAll();

        request.addEventListener(
            "success",
            (event) => {

                result = event.target.result;

            }
        );

        transaction.addEventListener(
            "complete",
            () => {

                resolve(result);

            }
        );

        transaction.addEventListener(
            "abort",
            () => {

                reject(
                    transaction.error ||
                    new Error(
                        "取得処理が中断されました。"
                    )
                );

            }
        );

    });

}

// データベースからの削除
function deleteMemoFromDB(memoId) {

    return new Promise((resolve, reject) => {

        const transaction =
            db.transaction(
                STORE_NAME,
                "readwrite"
            );

        const store = transaction.objectStore(STORE_NAME);

        transaction.addEventListener(
            "complete",
            () => {

                resolve();

            }
        );

        transaction.addEventListener(
            "abort",
            () => {

                reject(
                    transaction.error ||
                    new Error(
                        "削除処理が中断されました。"
                    )
                );

            }
        );

        store.delete(memoId);

    });

}

// アプリケーションの初期化
async function initialize() {

    databaseReady = false;

    updateUI();

    statusMessage.textContent = "データを読み込んでいます。";

    try {

        // データベースへの接続
        db = await openDatabase();

        // データベース構造の変更への対応
        db.addEventListener(
            "versionchange",
            () => {

                db.close();

                databaseReady = false;

                updateUI();

                statusMessage.textContent = "ページを再読み込みしてください。";

            }
        );

        // 保存済みデータの取得
        memos = await getAllMemosFromDB();

        // データベースの利用開始
        databaseReady = true;

        // 一覧表示の更新
        renderMemoList();

        statusMessage.textContent =
            "録音を開始してください。";

    } catch (error) {

        console.error(error);

        databaseReady = false;

        if (db !== null) {

            db.close();

            db = null;

        }

        statusMessage.textContent = "データベースの初期化に失敗しました。";

    } finally {

        updateUI();

    }

}

// ボタンのイベントリスナー
startButton.addEventListener(
    "click",
    startRecording
);

stopButton.addEventListener(
    "click",
    stopRecording
);

// updateUI();
// renderMemoList();
initialize();