# Practice understanding words

Что бы достичь уровня умения (одного из: знание - умение - навык) вам необходимо научиться читать и переводить слова, опираясь на звучание с русского на английский и наоборот с английского на русский (книга "Кратчайший путь к устной речи на английском языке Литвинов П.П." стр. 77).
При переводе с русского на английский вы проходите первый шаг в выражении своих мыслей (главное не начать подставлять в русское предложение английские слова), т.е. работа на систему output, это все что вы активно создаете. А при переводе с английского на русский это просто режим "ключ - значение" т.е. словарь, но тоже полезно и необходимо освоить для системы input, это все что вы пассивно воспринимаете.

### En to Ru

<div id="menu_words_en"></div>
<div id="control_en"></div>
<div id="listen_and_write_en"></div>
 
<br>
<table id="pixel_en" class="pixel-table"></table><br>


---

### Ru to En

<div id="menu_words_ru"></div>
<div id="control_ru"></div>
<div id="listen_and_write_ru"></div>

<br>
<table id="pixel_ru" class="pixel-table"></table><br>

---

Подборка уроков по группе слов 
* [learnenglish.britishcouncil.org](https://learnenglish.britishcouncil.org/free-resources/vocabulary/a1-a2)


<style>
.pixel-table td {
    width: 1px;
    height: 1px;
    padding: 10px 15px !important;
    margin: 15px 15px !important;
   
    position: relative;
    transition: background-color 0.1s ease;
}
</style>

<script>
let g_practice_en = null;
let g_practice_ru = null;

document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.globalScriptReady; 
{
        let editor_symbol = new EditorSymbol({callback: checkAnswerEn});

        g_practice_en = new PracticeWords({
            el_listen_and_write: document.getElementById('listen_and_write_en'), 
            el_exercise_control: document.getElementById('control_en'), 
            el_menu_words: document.getElementById('menu_words_en'), 
            el_pixel: document.getElementById('pixel_en'),
            editor_symbol: editor_symbol
        });
        g_practice_en.genExercisesListenAndWrite();    
}
{
        let editor_symbol = new EditorSymbol({callback: checkAnswerRu});

        g_practice_ru = new PracticeWords({
            el_listen_and_write: document.getElementById('listen_and_write_ru'), 
            el_exercise_control: document.getElementById('control_ru'), 
            el_menu_words: document.getElementById('menu_words_ru'), 
            el_pixel: document.getElementById('pixel_ru'),
            editor_symbol: editor_symbol,
            to_en: false
        });
        g_practice_ru.genExercisesListenAndWrite(); 
}

         
        
    } catch (error) {
        console.error("Error build:", error);
    }
});
 
function checkAnswerEn(value){
    value = textNormalize(value);
    return value==g_practice_en.getAnswer();
}
function checkAnswerRu(value){
    value = textNormalize(value);
    return value==g_practice_ru.getAnswer();
}
</script>    
