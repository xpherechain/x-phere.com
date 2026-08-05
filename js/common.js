//모바일메뉴
function menuOpen(obj){
	if($(obj).is('.active')) {
		$(obj).removeClass('active');
		$('.gnb-wrap').removeClass('active');
		popEnd();
	}else {
		$(obj).addClass('active');
		$('.gnb-wrap').addClass('active');
		popStart();
		// Pages without carousels don't load slick — guard before calling it.
		if ($.fn.slick) {
			$('.about-marquee').slick('setPosition');
			$('.roadmap-list').slick('setPosition');
		}
	}
};

//팝업시작
function popStart(){
	var scrolltop = $(window).scrollTop();
	if($('#body_temp').length == 0){
		$('<div id="body_temp" />')
		.append($('#wrap')
		.contents())
		.css({
			'top':'-'+(scrolltop) + 'px'
		})
		.appendTo('#wrap');
		$('body').addClass('lock');
	}
};

//팝업종료
function popEnd(){
	var bodyTemp = $('#body_temp');
	var scrolltop = Math.abs(bodyTemp.position().top);
	$('#wrap').append(bodyTemp.contents());
	bodyTemp.remove();        
	$('html, body').scrollTop(scrolltop);
	$('body').removeClass('lock');
};

//스크롤이동
function moveTo(taget){
	if($('.gnb-toggle').is('.active')) {
		$('.gnb-toggle').removeClass('active');
		$('.gnb-wrap').removeClass('active');
		popEnd();
	}
	var menuHeight = document.querySelector('#gnb').offsetHeight;
	var location = document.querySelector('#'+taget).offsetTop - menuHeight;
	window.scrollTo({top:location, behavior:'smooth'});
};


//버튼감지
/*document.addEventListener("DOMContentLoaded", function() {
    if (document.body.dataset.page === 'main') {
        const homeButton = document.querySelector('.gnb-menu li:nth-child(1) a');
        const partnerButton = document.querySelector('.gnb-menu li:nth-child(2) a');
        const ecoSection = document.getElementById('eco');

        window.addEventListener('scroll', function() {
            const scrollPosition = window.scrollY + window.innerHeight / 2;
            const ecoSectionTop = ecoSection.offsetTop;

            if (scrollPosition < ecoSectionTop) {
                homeButton.classList.add('active');
                partnerButton.classList.remove('active');
            } else {
                homeButton.classList.remove('active');
                partnerButton.classList.add('active');
            }
        });
    }
});*/